# PetFinder

Алга болсон нохой, муурыг эзэнтэй нь уулзуулах, амьтныхаа вакцин, хооллолт, эрүүл мэндийг нэг дор хөтлөх утасны апп.

> **Хөгжүүлэлтийн шатанд байна.** Бүртгэл, зар, зураг, чат жинхэнэ сервертэй. Доорх зургууд өмнөх хувилбарынх.

![PetFinder аппын нүүр дэлгэц](docs/petfinder-1-nuur.png)

## Юу хийдэг вэ

- **Хайх:** алга болсон, олдсон амьтдыг байршил, зай, үүлдрээр нь шүүж харна.
- **Зар түгээх:** амьтны мэдээллээс зурган зар бэлдээд хуваалцана.
- **Чат:** амьтан харсан, олсон хүн эзэнтэй нь апп дотроо бичилцэнэ. Утасны дугаар харагдахгүй.
- **Амьтны бүртгэл:** вакцин, туулгалт, жин, хоол, эмчийн үзлэгийг хөтөлж, сануулга тавина.

![Алга болсон, олдсон амьтан хайх](docs/petfinder-2-haih.png)
![Амьтны дэлгэрэнгүй ба зурган зар](docs/petfinder-3-zar-tugeeh.png)
![Вакцин, эрүүл мэндийн бүртгэл](docs/petfinder-4-vaktsin.png)

## Бүтэц

| Хавтас | Юу | Технологи |
| --- | --- | --- |
| [`app/`](app) | iPhone, Android апп | Expo SDK 58, React Native, TypeScript |
| [`supabase/`](supabase) | Өгөгдлийн сан, хандах эрх | Supabase, PostgreSQL, row level security |
| [`api/`](api) | Эхний серверийн хувилбар, апп одоо ашиглахгүй | Node.js, Express 5, Prisma 6, PostgreSQL |

## Ажиллуулах

[Node.js](https://nodejs.org) 24 LTS, утсан дээр **Expo Go** хэрэгтэй.

```
cd app
npm install
npm start
```

Гарсан QR кодыг утсаараа уншуулна. Дэлгэрэнгүй заавар: [аппын README](app/README.md), [серверийн README](api/README.md).

## Хараахан байхгүй

Апп хаалттай үеийн мэдэгдэл, нууц үг сэргээх, апп доторх газрын зураг, төлбөр.

## Зураг, дүрсний эх сурвалж

- Амьтдын жишээ зураг: [The Oxford-IIIT Pet Dataset](https://www.robots.ox.ac.uk/~vgg/data/pets/) (O. M. Parkhi, A. Vedaldi, A. Zisserman, C. V. Jawahar), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), засварласан.
- Дүрс: [Lucide](https://lucide.dev), ISC.
