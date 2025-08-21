# MediaChain

A blockchain-powered platform for digital media creators to track content creation, distribution, and royalties, ensuring fair compensation and IP protection using Clarity smart contracts.

---

## Overview

MediaChain leverages five core smart contracts to create a decentralized, transparent ecosystem for digital media creators, distributors, and consumers:

1. **Content Registry Contract** – Registers and tracks digital media assets with metadata (e.g., creator, license status).
2. **Royalty Distribution Contract** – Automates royalty splits based on predefined agreements.
3. **NFT Licensing Contract** – Issues NFTs for media assets with licensing metadata (e.g., "licensed," "streamed").
4. **Usage Tracking Contract** – Tracks content consumption via IoT oracles or streaming platforms.
5. **IP Protection Contract** – Integrates with WIPO standards for global IP verification and dispute resolution.

---

## Features

- **Content Registration**: Immutable record of media assets with creator metadata and version control.
- **Automated Royalties**: Transparent, real-time royalty splits for creators, collaborators, and distributors.
- **NFT Licensing**: Dynamic NFTs that update with licensing status (e.g., "streamed," "sold").
- **Usage Tracking**: Monitors content consumption on streaming devices via IoT oracles.
- **IP Protection**: Aligns with WIPO standards for global IP compliance and piracy prevention.
- **Anti-Piracy Measures**: Verifies authorized usage and flags unauthorized distribution.
- **Creator Economy**: Empowers creators with direct revenue streams and transparent analytics.

---

## Smart Contracts

### Content Registry Contract
- Registers media assets (e.g., music, NFTs) with metadata (creator, title, timestamp).
- Supports metadata updates for content versions (e.g., remixes, edits).
- Public query interface for asset verification.

### Royalty Distribution Contract
- Defines royalty splits (e.g., 70% creator, 20% distributor, 10% platform).
- Automates payouts in cryptocurrency or tokens upon consumption events.
- Transparent ledger for all royalty transactions.

### NFT Licensing Contract
- Mints NFTs for media assets with embedded licensing metadata.
- Updates NFT metadata for status changes (e.g., "licensed," "streamed").
- Enforces resale royalty rules for secondary markets.

### Usage Tracking Contract
- Integrates with IoT oracles or streaming platforms to log consumption events.
- Records usage data (e.g., streams, downloads) on-chain for transparency.
- Anti-fraud mechanisms to verify legitimate usage.

### IP Protection Contract
- Aligns with WIPO standards for global IP registration and verification.
- Logs IP disputes and resolutions on-chain.
- Flags unauthorized usage for piracy prevention.

---

## Installation

1. Install [Clarinet CLI](https://docs.hiro.so/clarinet/getting-started).
2. Clone this repository:
   ```bash
   git clone https://github.com/yourusername/mediachain.git
   ```
3. Run tests:
   ```bash
   npm test
   ```
4. Deploy contracts:
   ```bash
   clarinet deploy
   ```

---

## Usage

Each smart contract operates independently but integrates with others for a seamless media tracking and royalty system. Refer to individual contract documentation for function calls, parameters, and usage examples.

---

## License

MIT License