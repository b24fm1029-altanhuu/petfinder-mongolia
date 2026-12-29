# PetFinder утасны апп

Төөрсөн нохой, муурыг мэдээлэх, ойролцоохыг харах, олдсон гэж тэмдэглэх апп. Expo SDK 58 (React Native) ашигласан тул нэг код iPhone, Android хоёуланд ажиллана.

## Утсан дээрээ нээх

Хэрэгтэй зүйл: компьютер дээр [Node.js](https://nodejs.org) (24 LTS, эсвэл 22.13-аас дээш), утсан дээр App Store эсвэл Google Play-ээс **Expo Go**.

1. Энэ хавтсыг VS Code-оор нээгээд Terminal дээр:

   ```
   npm install
   npm start
   ```

2. Утас, компьютер хоёроо **нэг Wi-Fi**-д холбоно.
3. Terminal дээр гарсан QR кодыг Android дээр Expo Go дотроос, iPhone дээр Камераар уншуулна.

### Нээгдэхгүй бол

| Асуудал | Шийдэл |
| --- | --- |
| Утас холбогдохгүй, удаан ачаална | Windows-ийн Firewall асуувал Node.js-д **Allow** дарна. Болохгүй бол `npm run tunnel` (Expo бүртгэлээр `npx expo login` хийсэн байх ёстой) |
| PowerShell «running scripts is disabled» гэнэ | Terminal-ийн төрлийг **Command Prompt** болгоно |
| «Project is incompatible with this version of Expo Go» | Expo Go шинэ SDK руу шилжсэн байна. `npm install expo@latest`, дараа нь `npx expo install --fix` ажиллуулна |

## Жишээ өгөгдөл ба жинхэнэ API

Анхнаасаа апп **жишээ өгөгдлөөр** ажиллана: 6 зохиомол зар аппад суулгаатай, таны оруулсан зар зөвхөн тухайн утсанд хадгалагдана.

`petfinder-api` серверт холбох бол `.env.example`-ийг `.env` нэрээр хуулж, хаягийг нь бичээд `npm start`-ыг дахин ажиллуулна:

```
EXPO_PUBLIC_API_URL=http://192.168.1.5:3000
```

Утаснаас `localhost` ажиллахгүй, компьютерийн IP хаягийг бичнэ (`ipconfig` → IPv4 Address). API-д зураг хадгалах хэсэг байхгүй тул энэ горимд зургийн оронд интернэтэд байгаа зургийн холбоос асууна.

## Бүтэц

| Хаана | Юу |
| --- | --- |
| `src/app/(tabs)/index.tsx` | Хайх дэлгэц |
| `src/app/(tabs)/report.tsx` | Мэдээлэх маягт |
| `src/app/(tabs)/mine.tsx` | Миний зар |
| `src/app/pet/[id].tsx` | Дэлгэрэнгүй, «олдсон» |
| `src/lib/reports.ts` | Өгөгдөл: жишээ эсвэл API |
| `src/lib/samples.ts` | Жишээ зарууд |
| `src/theme.ts` | Figma-гийн өнгө, фонт |

## Хараахан байхгүй

Нэвтрэлт, эзэнтэй чатлах, апп доторх газрын зураг, зураг серверт хадгалах, мэдэгдэл, үрчлэлт, дэлгүүр.

## Зураг, дүрс

Жишээ зураг: Oxford-IIIT Pet Dataset, CC BY-SA 4.0, засварласан. Дүрс: Lucide, ISC.
