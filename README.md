# ไทยแลนด์ไฟติ้ง

เกมต่อสู้พิกเซล 2D เล่นในเบราว์เซอร์ ไม่ต้องติดตั้งอะไร

## เปิดเว็บด้วย GitHub กับ Netlify

1. สร้าง repository ใหม่ที่ https://github.com/new ตั้งเป็น **Private**
2. กด **uploading an existing file** แล้วลาก**ของทุกอย่างข้างใน**โฟลเดอร์นี้ไปวาง (ไม่ใช่ลากทั้งโฟลเดอร์) จากนั้นกด **Commit changes**
   - หน้าแรกของ repository ต้องเห็นไฟล์ `netlify.toml` กับโฟลเดอร์ `public` และ `netlify`
3. เข้า https://app.netlify.com ล็อกอินด้วย GitHub เลือก **Add new project > Import an existing project > GitHub** แล้วเลือก repository นี้
4. ไม่ต้องแก้ค่าใด ๆ กด **Deploy**

อัปโหลดไฟล์ใหม่ทับใน GitHub เมื่อไร Netlify จะอัปเดตเว็บให้เอง

ต้องผ่าน GitHub หรือ Netlify CLI เท่านั้น ถ้าลากโฟลเดอร์ใส่ Netlify ตรง ๆ เกมจะเปิดได้แต่ออนไลน์จะใช้ไม่ได้

## ไฟล์ในนี้

- `public/` ตัวเกมทั้งหมด
- `public/js/site.js` ซ่อนตัวละครออกจากเว็บได้
- `public/js/dekdee.js` กับ `public/img/dekdee.*.webp` ภาพตัวละคร Dekdee (หมวดซีรีส์ตัวละคร)
- `public/js/rian.js` กับ `public/img/rian.*.webp` ภาพตัวละคร Rian (หมวดซีรีส์ตัวละคร)
- `public/js/web.js` ระบบห้องออนไลน์ฝั่งผู้เล่น
- `public/js/touch.js` ปุ่มบนมือถือ
- `netlify/functions/room.mjs` จุดนัดพบของห้องออนไลน์ เก็บข้อมูลชั่วคราวใน Netlify Blobs
- `netlify.toml` ค่าตั้งของ Netlify

## ถ้าเพื่อนบางคนต่อออนไลน์ไม่ติด

เกมให้สองเครื่องต่อกันตรง ๆ เน็ตมือถือหรือเน็ตโรงเรียนบางที่กันไว้ แก้ได้โดยเพิ่มตัวช่วยส่งต่อของ Cloudflare
สร้าง TURN key ที่ https://dash.cloudflare.com/?to=/:account/calls แล้วใส่สองค่านี้ใน Netlify ที่ **Project configuration > Environment variables** จากนั้นสั่ง deploy ใหม่

- `TURN_KEY_ID`
- `TURN_KEY_API_TOKEN`

ห้ามใส่สองค่านี้ลงในไฟล์บน GitHub

## ให้ Google ค้นเจอ

ตอนนี้ตั้งไว้ไม่ให้ขึ้นใน Google ถ้าอยากให้ค้นเจอ ลบบรรทัด `<meta name="robots" content="noindex">` ใน `public/index.html`

## เครดิต

เสียงพากย์ AK สร้างด้วย AI จาก elevenlabs.io ฟอนต์ Kanit และ Chakra Petch ใช้สัญญา SIL Open Font License
