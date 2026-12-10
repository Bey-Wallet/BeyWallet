<h1 align="center">Bey Wallet</h1>

<p align="center">
  Send, receive and spend Bitcoin privately.<br />
  Even without an internet connection.<sup><a href="https://bey.cash/guides/offline-payments">*</a></sup>
</p>

<p align="center">
  <a href="https://bey.cash/releases">Download for Android</a> ·
  <a href="https://bey.cash">bey.cash</a> ·
  <a href="https://bey.cash/help">Help Center</a> ·
  <a href="docs/README.md">Developer docs</a>
</p>

## What is Bey Wallet?

Bey is an open-source Android wallet for Bitcoin-backed Cashu ecash. Use it to pay and get paid over Lightning, exchange ecash in person, or share a payment in a Nostr conversation.

<img src="docs/screenshots/Github.png" alt="Bey Wallet banner showing checkout, the home screen, and mint details" width="100%" />

## Overview

Bey keeps your ecash and wallet records on your phone. You choose which mints issue and redeem your ecash. The same wallet has a checkout for Cashu and Lightning sales, with a separate POS view in History. [Choosing a mint](https://bey.cash/guides/choosing-a-mint)

## How it works

1. **Connect a mint.** Create or restore a wallet and connect a Cashu mint you trust.
2. **Add funds.** Pay a Lightning invoice from a compatible mint to collect ecash, or receive a Cashu token from another wallet.
3. **Pay someone.** Share ecash by QR or text, tap compatible NFC phones, or send ecash in a Nostr conversation. For a Lightning payment, scan or paste the invoice.
4. **Take a sale.** Open **Receive → Point of sale**, enter the amount, then tap **Charge**. Show a Cashu request or Lightning invoice QR. For a supported Cashu NFC pairing, follow the tap prompts. Check for a completed receipt before handing over the goods. [Merchant guide](https://bey.cash/guides/accepting-payments)

Nearby ecash can travel offline if the sender already has suitable coins. The recipient can check and redeem the token when they reconnect to the issuing mint. [Offline payments guide](https://bey.cash/guides/offline-payments)

## What Bey supports

### Checkout

- Enter a sale in sats or your selected fiat currency under **Receive → Point of sale**.
- Offer a Cashu payment request or a Lightning invoice from the same checkout.
- See when a payment is verified, start the next sale, and look up receipts in POS history.

### Pay and receive

- Share Cashu tokens by QR code or through Android’s share sheet. Use animated QR codes for larger tokens.
- Exchange ecash with compatible Android wallets over NFC. Nearby transfers can work offline when the sender has suitable coins. The recipient needs a connection to the issuing mint to redeem them. [NFC compatibility](docs/nfc-compatibility.md)
- Create and pay Lightning invoices, pay Lightning addresses, and deposit or withdraw on-chain Bitcoin through compatible mints.

### People and identity

- Find contacts by Nostr public key or NIP-05 address.
- Send ecash or share a payment request within an encrypted Nostr conversation.
- Claim an optional `@bey.cash` username or enable a separate Lightning receiving address. [People and Nostr](docs/features/people-and-nostr.md) · [Lightning addresses](docs/lightning-address.md)

### Mints and activity

- Choose which mints to trust, check their supported payment methods, and see balances per mint.
- Swap ecash between compatible mints with fee review. [Mint swaps](docs/swap-verification.md)
- Search history, check pending payments, and open or share receipts. [Transaction receipts](docs/transaction-receipts.md)

### Backup and recovery

- Protect wallet access with device authentication.
- Restore from a recovery phrase or an exported wallet file and scan selected mints for recoverable funds.
- Keep recovery phrases and wallet exports private. Exported files are unencrypted and may contain spendable ecash.

## Wallet compatibility

- **Cashu tokens by QR or text.** [Cashu.me](https://github.com/cashubtc/wallet), [Minibits](https://github.com/minibits-cash/minibits_wallet), [eNuts](https://enuts.cash/), [Macadamia](https://macadamia.cash/), and [Sovran](https://play.google.com/store/apps/details?id=com.sovranbitcoin) support standard Cashu token exchange. Interoperability depends on matching the [token format](https://github.com/cashubtc/nuts/blob/main/00.md#serialization-of-tokens) and the recipient being able to redeem from the issuing mint. Cashu payment request QR codes also require the paying wallet to support [NUT-18](https://github.com/cashubtc/nuts/blob/main/18.md).
- **NFC tap to pay.** [Numo lists Bey](https://numopay.org/#wallets) as a wallet for paying at its terminals. Bey’s test notes record a Numo NFC read and a separate successful NFC payment into a Bey request. They also record earlier NFC issues with Minibits and Cashu.me that still need a device retest. Pairings with other wallets depend on the apps supporting the same NFC flow. [NFC device notes](docs/nfc-compatibility.md) · [NFC interoperability notes](docs/nfc-sheet.md#device-checks-still-required)
- **Lightning invoice QR.** Wallets that pay standard BOLT11 invoices can pay a Bey Lightning checkout QR, including Strike, Blink, Zeus, and Wallet of Satoshi. [Merchant guide](https://bey.cash/guides/accepting-payments)

## Install on Android

Download the APK and follow the setup guide. A Cashu balance is a claim on the mint that issued it. [Android downloads](https://bey.cash/releases) · [GitHub Releases](https://github.com/Bey-Wallet/BeyWallet/releases) · [Bey Help Center](https://bey.cash/help)

## Build Bey from source

Use Node.js compatible with Expo SDK 54, Yarn 4.5.0, and Android Studio with a JDK.

```bash
git clone https://github.com/Bey-Wallet/BeyWallet.git
cd BeyWallet
yarn install
yarn android
```

Once the development client is installed, start Metro with `yarn start`. On a machine with limited RAM, use `yarn start:low-memory`. Use `yarn ios` on macOS with Xcode. [EAS build profiles](eas.json) · [Development memory notes](docs/development-memory.md)

Run `yarn validate` before submitting changes. Test NFC, biometrics, and payment flows on a device.

### Tech stack

- **App:** TypeScript and React Native with Expo, Expo Router for navigation, and Tamagui for UI.
- **Payments and messaging:** Coco Cashu handles wallet operations. `nostr-tools` handles Nostr events, and outgoing chat uses NIP-17 by default.
- **Local data:** Expo SQLite with SQLCipher stores wallet records. Zustand and TanStack Query manage app state and queries.
- **Android tap-to-pay:** Native NFC support uses Host Card Emulation to exchange Cashu payment requests and tokens with compatible devices.

The [architecture guide](docs/folder-structure.md) covers the route, feature, service, and storage boundaries.

---

[Contributing](CONTRIBUTING.md) · [Report an issue](https://github.com/Bey-Wallet/BeyWallet/issues) · [Changelog](CHANGELOG.md)

Bey Wallet is licensed under [AGPL-3.0-only](LICENSE). TikTok Sans is bundled under the [SIL Open Font License 1.1](src/assets/fonts/TikTokSans-OFL.txt).
