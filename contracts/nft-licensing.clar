;; NFT Licensing Contract
;; Clarity v2
;; Manages minting, transferring, and licensing of NFTs for media assets with dynamic metadata

(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INVALID-NFT-ID u101)
(define-constant ERR-ALREADY-MINTED u102)
(define-constant ERR-NOT-OWNER u103)
(define-constant ERR-INVALID-METADATA u104)
(define-constant ERR-CONTRACT-PAUSED u105)
(define-constant ERR-ZERO-ADDRESS u106)
(define-constant ERR-INVALID-ROYALTY-PERCENT u107)
(define-constant ERR-INSUFFICIENT-PAYMENT u108)

;; Contract metadata
(define-constant CONTRACT-NAME "MediaChain NFT Licensing")
(define-constant MAX-NFT-SUPPLY u1000000) ;; Max 1M NFTs
(define-constant MAX-ROYALTY-PERCENT u10000) ;; 100% in basis points (100.00%)

;; Admin and contract state
(define-data-var admin principal tx-sender)
(define-data-var paused bool false)
(define-data-var total-nfts uint u0)

;; NFT data structures
(define-map nfts
  { nft-id: uint }
  { owner: principal, creator: principal, metadata: (string-utf8 256), royalty-percent: uint }
)
(define-map license-status
  { nft-id: uint }
  { status: (string-utf8 64), updated-at: uint }
)
(define-map royalties-accrued
  { nft-id: uint, recipient: principal }
  { amount: uint }
)

;; Private helper: is-admin
(define-private (is-admin)
  (is-eq tx-sender (var-get admin))
)

;; Private helper: ensure not paused
(define-private (ensure-not-paused)
  (asserts! (not (var-get paused)) (err ERR-CONTRACT-PAUSED))
)

;; Private helper: validate metadata
(define-private (validate-metadata (metadata (string-utf8 256)))
  (and (> (len metadata) u0) (<= (len metadata) u256))
)

;; Transfer admin rights
(define-public (transfer-admin (new-admin principal))
  (begin
    (asserts! (is-admin) (err ERR-NOT-AUTHORIZED))
    (asserts! (not (is-eq new-admin 'SP000000000000000000002Q6VF78)) (err ERR-ZERO-ADDRESS))
    (var-set admin new-admin)
    (ok true)
  )
)

;; Pause/unpause the contract
(define-public (set-paused (pause bool))
  (begin
    (asserts! (is-admin) (err ERR-NOT-AUTHORIZED))
    (var-set paused pause)
    (ok pause)
  )
)

;; Mint a new NFT with licensing metadata
(define-public (mint-nft (recipient principal) (metadata (string-utf8 256)) (royalty-percent uint))
  (begin
    (ensure-not-paused)
    (asserts! (is-admin) (err ERR-NOT-AUTHORIZED))
    (asserts! (not (is-eq recipient 'SP000000000000000000002Q6VF78)) (err ERR-ZERO-ADDRESS))
    (asserts! (validate-metadata metadata) (err ERR-INVALID-METADATA))
    (asserts! (<= royalty-percent MAX-ROYALTY-PERCENT) (err ERR-INVALID-ROYALTY-PERCENT))
    (let ((nft-id (+ (var-get total-nfts) u1)))
      (asserts! (<= nft-id MAX-NFT-SUPPLY) (err ERR-ALREADY-MINTED))
      (map-set nfts
        { nft-id: nft-id }
        { owner: recipient, creator: tx-sender, metadata: metadata, royalty-percent: royalty-percent }
      )
      (map-set license-status
        { nft-id: nft-id }
        { status: u"minted", updated-at: block-height }
      )
      (var-set total-nfts nft-id)
      (ok nft-id)
    )
  )
)

;; Transfer NFT with royalty enforcement
(define-public (transfer-nft (nft-id uint) (recipient principal) (sale-price uint))
  (begin
    (ensure-not-paused)
    (asserts! (not (is-eq recipient 'SP000000000000000000002Q6VF78)) (err ERR-ZERO-ADDRESS))
    (match (map-get? nfts { nft-id: nft-id })
      nft-data
      (let
        (
          (owner (get owner nft-data))
          (creator (get creator nft-data))
          (royalty-percent (get royalty-percent nft-data))
          (royalty-amount (/ (* sale-price royalty-percent) MAX-ROYALTY-PERCENT))
        )
        (asserts! (is-eq tx-sender owner) (err ERR-NOT-OWNER))
        (asserts! (>= sale-price royalty-amount) (err ERR-INSUFFICIENT-PAYMENT))
        (map-set nfts
          { nft-id: nft-id }
          { owner: recipient, creator: creator, metadata: (get metadata nft-data), royalty-percent: royalty-percent }
        )
        (map-set royalties-accrued
          { nft-id: nft-id, recipient: creator }
          { amount: (+ royalty-amount (default-to u0 (map-get? royalties-accrued { nft-id: nft-id, recipient: creator }))) }
        )
        (ok true)
      )
      (err ERR-INVALID-NFT-ID)
    )
  )
)

;; Update NFT licensing status
(define-public (update-license-status (nft-id uint) (new-status (string-utf8 64)))
  (begin
    (ensure-not-paused)
    (match (map-get? nfts { nft-id: nft-id })
      nft-data
      (begin
        (asserts! (or (is-admin) (is-eq tx-sender (get creator nft-data))) (err ERR-NOT-AUTHORIZED))
        (asserts! (> (len new-status) u0) (err ERR-INVALID-METADATA))
        (map-set license-status
          { nft-id: nft-id }
          { status: new-status, updated-at: block-height }
        )
        (ok true)
      )
      (err ERR-INVALID-NFT-ID)
    )
  )
)

;; Update NFT metadata
(define-public (update-metadata (nft-id uint) (new-metadata (string-utf8 256)))
  (begin
    (ensure-not-paused)
    (match (map-get? nfts { nft-id: nft-id })
      nft-data
      (begin
        (asserts! (or (is-admin) (is-eq tx-sender (get creator nft-data))) (err ERR-NOT-AUTHORIZED))
        (asserts! (validate-metadata new-metadata) (err ERR-INVALID-METADATA))
        (map-set nfts
          { nft-id: nft-id }
          {
            owner: (get owner nft-data),
            creator: (get creator nft-data),
            metadata: new-metadata,
            royalty-percent: (get royalty-percent nft-data)
          }
        )
        (ok true)
      )
      (err ERR-INVALID-NFT-ID)
    )
  )
)

;; Claim accrued royalties
(define-public (claim-royalties (nft-id uint))
  (begin
    (ensure-not-paused)
    (match (map-get? nfts { nft-id: nft-id })
      nft-data
      (let
        (
          (creator (get creator nft-data))
          (royalty-amount (default-to u0 (map-get? royalties-accrued { nft-id: nft-id, recipient: creator })))
        )
        (asserts! (is-eq tx-sender creator) (err ERR-NOT-AUTHORIZED))
        (asserts! (> royalty-amount u0) (err ERR-INSUFFICIENT-PAYMENT))
        (map-delete royalties-accrued { nft-id: nft-id, recipient: creator })
        (ok royalty-amount)
      )
      (err ERR-INVALID-NFT-ID)
    )
  )
)

;; Read-only: Get NFT details
(define-read-only (get-nft-details (nft-id uint))
  (match (map-get? nfts { nft-id: nft-id })
    nft-data (ok nft-data)
    (err ERR-INVALID-NFT-ID)
  )
)

;; Read-only: Get license status
(define-read-only (get-license-status (nft-id uint))
  (match (map-get? license-status { nft-id: nft-id })
    status-data (ok status-data)
    (err ERR-INVALID-NFT-ID)
  )
)

;; Read-only: Get accrued royalties
(define-read-only (get-accrued-royalties (nft-id uint) (recipient principal))
  (ok (default-to u0 (map-get? royalties-accrued { nft-id: nft-id, recipient: recipient })))
)

;; Read-only: Get total NFTs minted
(define-read-only (get-total-nfts)
  (ok (var-get total-nfts))
)

;; Read-only: Get admin
(define-read-only (get-admin)
  (ok (var-get admin))
)

;; Read-only: Check if paused
(define-read-only (is-paused)
  (ok (var-get paused))
)