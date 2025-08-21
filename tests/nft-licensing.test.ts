import { describe, it, expect, beforeEach } from "vitest";

// Mock contract state
interface NFTData {
  owner: string;
  creator: string;
  metadata: string;
  royaltyPercent: bigint;
}

interface LicenseStatus {
  status: string;
  updatedAt: bigint;
}

interface MockContract {
  admin: string;
  paused: boolean;
  totalNfts: bigint;
  nfts: Map<string, NFTData>;
  licenseStatus: Map<string, LicenseStatus>;
  royaltiesAccrued: Map<string, bigint>;
  MAX_NFT_SUPPLY: bigint;
  MAX_ROYALTY_PERCENT: bigint;

  isAdmin(caller: string): boolean;
  setPaused(caller: string, pause: boolean): { value: boolean } | { error: number };
  mintNft(caller: string, recipient: string, metadata: string, royaltyPercent: bigint): { value: bigint } | { error: number };
  transferNft(caller: string, nftId: bigint, recipient: string, salePrice: bigint): { value: boolean } | { error: number };
  updateLicenseStatus(caller: string, nftId: bigint, newStatus: string): { value: boolean } | { error: number };
  updateMetadata(caller: string, nftId: bigint, newMetadata: string): { value: boolean } | { error: number };
  claimRoyalties(caller: string, nftId: bigint): { value: bigint } | { error: number };
  getNftDetails(nftId: bigint): { value: NFTData } | { error: number };
  getLicenseStatus(nftId: bigint): { value: LicenseStatus } | { error: number };
  getAccruedRoyalties(nftId: bigint, recipient: string): { value: bigint };
}

const mockContract: MockContract = {
  admin: "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM",
  paused: false,
  totalNfts: 0n,
  nfts: new Map<string, NFTData>(),
  licenseStatus: new Map<string, LicenseStatus>(),
  royaltiesAccrued: new Map<string, bigint>(),
  MAX_NFT_SUPPLY: 1_000_000n,
  MAX_ROYALTY_PERCENT: 10_000n,

  isAdmin(caller: string): boolean {
    return caller === this.admin;
  },

  setPaused(caller: string, pause: boolean) {
    if (!this.isAdmin(caller)) return { error: 100 };
    this.paused = pause;
    return { value: pause };
  },

  mintNft(caller: string, recipient: string, metadata: string, royaltyPercent: bigint) {
    if (this.paused) return { error: 105 };
    if (!this.isAdmin(caller)) return { error: 100 };
    if (recipient === "SP000000000000000000002Q6VF78") return { error: 106 };
    if (metadata.length === 0 || metadata.length > 256) return { error: 104 };
    if (royaltyPercent > this.MAX_ROYALTY_PERCENT) return { error: 107 };
    const nftId = this.totalNfts + 1n;
    if (nftId > this.MAX_NFT_SUPPLY) return { error: 102 };
    this.nfts.set(nftId.toString(), { owner: recipient, creator: caller, metadata, royaltyPercent });
    this.licenseStatus.set(nftId.toString(), { status: "minted", updatedAt: 100n });
    this.totalNfts = nftId;
    return { value: nftId };
  },

  transferNft(caller: string, nftId: bigint, recipient: string, salePrice: bigint) {
    if (this.paused) return { error: 105 };
    if (recipient === "SP000000000000000000002Q6VF78") return { error: 106 };
    const nft = this.nfts.get(nftId.toString());
    if (!nft) return { error: 101 };
    if (nft.owner !== caller) return { error: 103 };
    const royaltyAmount = (salePrice * nft.royaltyPercent) / this.MAX_ROYALTY_PERCENT;
    if (salePrice < royaltyAmount) return { error: 108 };
    this.nfts.set(nftId.toString(), { ...nft, owner: recipient });
    const royaltyKey = `${nftId}-${nft.creator}`;
    this.royaltiesAccrued.set(royaltyKey, (this.royaltiesAccrued.get(royaltyKey) || 0n) + royaltyAmount);
    return { value: true };
  },

  updateLicenseStatus(caller: string, nftId: bigint, newStatus: string) {
    if (this.paused) return { error: 105 };
    const nft = this.nfts.get(nftId.toString());
    if (!nft) return { error: 101 };
    if (!this.isAdmin(caller) && caller !== nft.creator) return { error: 100 };
    if (newStatus.length === 0) return { error: 104 };
    this.licenseStatus.set(nftId.toString(), { status: newStatus, updatedAt: 101n });
    return { value: true };
  },

  updateMetadata(caller: string, nftId: bigint, newMetadata: string) {
    if (this.paused) return { error: 105 };
    const nft = this.nfts.get(nftId.toString());
    if (!nft) return { error: 101 };
    if (!this.isAdmin(caller) && caller !== nft.creator) return { error: 100 };
    if (newMetadata.length === 0 || newMetadata.length > 256) return { error: 104 };
    this.nfts.set(nftId.toString(), { ...nft, metadata: newMetadata });
    return { value: true };
  },

  claimRoyalties(caller: string, nftId: bigint) {
    if (this.paused) return { error: 105 };
    const nft = this.nfts.get(nftId.toString());
    if (!nft) return { error: 101 };
    if (caller !== nft.creator) return { error: 100 };
    const royaltyKey = `${nftId}-${nft.creator}`;
    const royaltyAmount = this.royaltiesAccrued.get(royaltyKey) || 0n;
    if (royaltyAmount === 0n) return { error: 108 };
    this.royaltiesAccrued.delete(royaltyKey);
    return { value: royaltyAmount };
  },

  getNftDetails(nftId: bigint) {
    const nft = this.nfts.get(nftId.toString());
    if (!nft) return { error: 101 };
    return { value: nft };
  },

  getLicenseStatus(nftId: bigint) {
    const status = this.licenseStatus.get(nftId.toString());
    if (!status) return { error: 101 };
    return { value: status };
  },

  getAccruedRoyalties(nftId: bigint, recipient: string) {
    return { value: this.royaltiesAccrued.get(`${nftId}-${recipient}`) || 0n };
  },
};

describe("MediaChain NFT Licensing Contract", () => {
  beforeEach(() => {
    mockContract.admin = "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM";
    mockContract.paused = false;
    mockContract.totalNfts = 0n;
    mockContract.nfts = new Map();
    mockContract.licenseStatus = new Map();
    mockContract.royaltiesAccrued = new Map();
  });

  it("should mint an NFT when called by admin", () => {
    const result = mockContract.mintNft(
      mockContract.admin,
      "ST2CY5...",
      "ipfs://metadata.json",
      1000n, // 10% royalty
    );
    expect(result).toEqual({ value: 1n });
    expect(mockContract.nfts.get("1")).toEqual({
      owner: "ST2CY5...",
      creator: mockContract.admin,
      metadata: "ipfs://metadata.json",
      royaltyPercent: 1000n,
    });
    expect(mockContract.licenseStatus.get("1")).toEqual({ status: "minted", updatedAt: 100n });
  });

  it("should prevent minting when paused", () => {
    mockContract.setPaused(mockContract.admin, true);
    const result = mockContract.mintNft(mockContract.admin, "ST2CY5...", "ipfs://metadata.json", 1000n);
    expect(result).toEqual({ error: 105 });
  });

  it("should prevent non-admin from minting", () => {
    const result = mockContract.mintNft("ST2CY5...", "ST3NB...", "ipfs://metadata.json", 1000n);
    expect(result).toEqual({ error: 100 });
  });

  it("should transfer NFT and accrue royalties", () => {
    mockContract.mintNft(mockContract.admin, "ST2CY5...", "ipfs://metadata.json", 1000n); // 10% royalty
    const result = mockContract.transferNft("ST2CY5...", 1n, "ST3NB...", 1000n);
    expect(result).toEqual({ value: true });
    expect(mockContract.nfts.get("1")?.owner).toBe("ST3NB...");
    expect(mockContract.royaltiesAccrued.get(`1-${mockContract.admin}`)).toBe(100n); // 10% of 1000
  });

  it("should prevent transfer by non-owner", () => {
    mockContract.mintNft(mockContract.admin, "ST2CY5...", "ipfs://metadata.json", 1000n);
    const result = mockContract.transferNft("ST3NB...", 1n, "ST4RE...", 1000n);
    expect(result).toEqual({ error: 103 });
  });

  it("should update license status by creator", () => {
    mockContract.mintNft(mockContract.admin, "ST2CY5...", "ipfs://metadata.json", 1000n);
    const result = mockContract.updateLicenseStatus(mockContract.admin, 1n, "streamed");
    expect(result).toEqual({ value: true });
    expect(mockContract.licenseStatus.get("1")).toEqual({ status: "streamed", updatedAt: 101n });
  });

  it("should update metadata by creator", () => {
    mockContract.mintNft(mockContract.admin, "ST2CY5...", "ipfs://metadata.json", 1000n);
    const result = mockContract.updateMetadata(mockContract.admin, 1n, "ipfs://new-metadata.json");
    expect(result).toEqual({ value: true });
    expect(mockContract.nfts.get("1")?.metadata).toBe("ipfs://new-metadata.json");
  });

  it("should allow creator to claim royalties", () => {
    mockContract.mintNft(mockContract.admin, "ST2CY5...", "ipfs://metadata.json", 1000n);
    mockContract.transferNft("ST2CY5...", 1n, "ST3NB...", 1000n); // Accrues 100 royalty
    const result = mockContract.claimRoyalties(mockContract.admin, 1n);
    expect(result).toEqual({ value: 100n });
    expect(mockContract.royaltiesAccrued.get(`1-${mockContract.admin}`)).toBeUndefined();
  });

  it("should prevent claiming royalties with zero amount", () => {
    mockContract.mintNft(mockContract.admin, "ST2CY5...", "ipfs://metadata.json", 1000n);
    const result = mockContract.claimRoyalties(mockContract.admin, 1n);
    expect(result).toEqual({ error: 108 });
  });

  it("should return NFT details", () => {
    mockContract.mintNft(mockContract.admin, "ST2CY5...", "ipfs://metadata.json", 1000n);
    const result = mockContract.getNftDetails(1n);
    expect(result).toEqual({
      value: {
        owner: "ST2CY5...",
        creator: mockContract.admin,
        metadata: "ipfs://metadata.json",
        royaltyPercent: 1000n,
      },
    });
  });

  it("should return license status", () => {
    mockContract.mintNft(mockContract.admin, "ST2CY5...", "ipfs://metadata.json", 1000n);
    const result = mockContract.getLicenseStatus(1n);
    expect(result).toEqual({ value: { status: "minted", updatedAt: 100n } });
  });

  it("should return accrued royalties", () => {
    mockContract.mintNft(mockContract.admin, "ST2CY5...", "ipfs://metadata.json", 1000n);
    mockContract.transferNft("ST2CY5...", 1n, "ST3NB...", 1000n);
    const result = mockContract.getAccruedRoyalties(1n, mockContract.admin);
    expect(result).toEqual({ value: 100n });
  });
});