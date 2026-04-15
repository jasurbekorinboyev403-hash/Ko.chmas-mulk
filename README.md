# RealEstate Chain DApp

Blockchain asosidagi ko‘chmas mulk savdosi va ro‘yxatga olish loyihasi. Ushbu repo uy, yer va ofislarni on-chain ro‘yxatdan o‘tkazish, mulk egasini tekshirish, hujjatlarni saqlash, kirish huquqlarini boshqarish va mulkning to‘liq tarixini ko‘rish uchun tayyorlangan.

## Asosiy imkoniyatlar

- Mulkni `House`, `Land`, `Office` turlari bo‘yicha blockchain’da ro‘yxatdan o‘tkazish
- Mulk egasini verifier yoki admin orqali tasdiqlash
- Mulkni sotish yoki boshqa wallet’ga o‘tkazish
- Hujjat havolasi va hash qiymatini blockchain bilan bog‘lash
- Kim mulk ma’lumotlarini ko‘ra olishini belgilash
- Mulk bo‘yicha barcha amallar tarixini ko‘rsatish
- Demo rejim va on-chain rejimni bir interfeysda ishlatish

## Repo tuzilmasi

- `contracts/RealEstateRegistry.sol` - asosiy smart contract
- `index.html` - GitHub Pages uchun tayyor frontend
- `src/app.js` - demo/on-chain logikasi
- `src/styles.css` - dashboard dizayni

## Smart contract funksiyalari

- `registerProperty(...)`
- `verifyOwner(...)`
- `transferProperty(...)`
- `addDocument(...)`
- `grantAccess(...)`
- `revokeAccess(...)`
- `getProperty(...)`
- `getPropertyDocuments(...)`
- `getPropertyHistory(...)`

## Qanday ishlatish

### 1. Lokal ochish

`index.html` faylini brauzerda oching. Demo rejim darhol ishlaydi.

### 2. Contract’ni Remix orqali deploy qilish

1. [Remix IDE](https://remix.ethereum.org) ga kiring.
2. `contracts/RealEstateRegistry.sol` faylini joylang.
3. Solidity compiler `0.8.20` bilan compile qiling.
4. `Injected Provider - MetaMask` tanlang.
5. `Sepolia` yoki `Base Sepolia` tarmog‘iga deploy qiling.
6. Olingan contract address’ni frontend dagi `Contract address` maydoniga kiriting.
7. `Wallet ulash` va `On-chain faollashtirish` tugmalarini bosing.

### 3. GitHub’ga joylash

```bash
git init
git add .
git commit -m "Initial real estate web3 dapp"
git branch -M main
git remote add origin https://github.com/USERNAME/realestate-chain-dapp.git
git push -u origin main
```

### 4. GitHub Pages ga bepul deploy

1. GitHub repo ichida `Settings -> Pages` bo‘limiga kiring.
2. `Deploy from a branch` tanlang.
3. `main` branch va `/root` papkani tanlang.
4. Save bosing.
5. Bir necha daqiqada loyiha public URL’da ishlaydi.

## Tavsiya etilgan free deployment variantlari

- GitHub Pages
- Netlify
- Cloudflare Pages
- Vercel

## Hujjatlarni saqlash bo‘yicha tavsiya

1. Hujjatni IPFS ga yuklang
2. URI/CID ni oling
3. Fayl hash’ini hisoblang
4. `addDocument` orqali URI va hash’ni contract’ga yozing

## Topshiriq talablariga mosligi

- Ko‘chmas mulkni blockchain tizimida ro‘yxatdan o‘tkazadi
- Mulk egasini tekshiradi
- Mulkni sotish yoki boshqa shaxsga o‘tkazishni bajaradi
- Mulk hujjatlarini blockchain bilan bog‘lab saqlaydi
- Ma’lumotlarga kirish huquqlarini boshqaradi
- Mulkning to‘liq tarixini ko‘rsatadi

## Eslatma

Hozirgi muhitda internet cheklangan. Shu sabab GitHub’ga push qilish va real serverga deploy qilish buyruqlari tayyorlangan, lekin ularni shu sessiyada bevosita bajarish uchun internet va hisob ma’lumotlari kerak bo‘ladi.
