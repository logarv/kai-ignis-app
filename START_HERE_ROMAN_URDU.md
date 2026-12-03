# KAI & IGNIS app — Roman Urdu mein shuru karne ka tareeqa

## Aapko kya mil raha hai?

Yeh aapki habit/streak app ka pehla working web-app version hai. Isay Vercel par free personal project ke taur par host karke Android Chrome se install kiya ja sakta hai.

## Step 1 — ZIP extract karein

ZIP download karke Windows par right-click → **Extract All** karein. Folder ka naam `kai-ignis-pwa` rehne dein.

## Step 2 — GitHub par upload

1. https://github.com par free account banayein/login karein.
2. **New repository** par click karein.
3. Repository ka naam `kai-ignis` rakh dein aur Public ya Private choose karein.
4. Repository banne ke baad **Add file → Upload files** select karein.
5. ZIP ko extract karne ke baad folder ke **andar ki tamam files aur folders** upload karein. Sirf ZIP file upload na karein.
6. Neeche **Commit changes** press karein.

## Step 3 — Vercel par deploy

1. https://vercel.com kholein aur GitHub se sign in karein.
2. **Add New → Project** press karein.
3. Apna `kai-ignis` GitHub repository Import karein.
4. Framework `Vite` select rehne dein.
5. Build Command: `npm run build`
6. Output Directory: `dist`
7. Install Command: `npm install`
8. **Deploy** press karein.

Aapko `https://....vercel.app` link milega.

## Step 4 — Android par install

1. Apne Android phone mein Chrome kholein.
2. Vercel ka `https://....vercel.app` link open karein.
3. Top-right 3 dots `⋮` press karein.
4. **Install app** ya **Add to Home screen** choose karein.
5. Install confirm karein. Ab app icon se khul jayegi.

## Step 5 — Apni routine banayein

1. App mein **Today → Create your first session** press karein.
2. Session ka naam likhein, example `Morning Session`.
3. 15, 30, 60, 90 din ya custom end date select karein.
4. Session banne ke baad **Add a goal** press karein.
5. Goal name, session, category, start time aur end time set karein.
6. Isi session mein Brush, Namaz, Exercise, Breakfast jaise goals add karein.
7. Doosra session bhi bana sakte hain, jaise `Study Session`.
8. Do sessions ke goals ka exact same time ho to woh Today timeline par ek shared block mein dikhte hain.
9. Goal ke waqt mein **Complete** press karein. Har completed goal ek building piece deta hai.
10. Session ka target streak poora hoga to World mein permanent landmark add hoga.

## Zaroori baatein

- Goal ka time window khatam hone ke baad usay complete nahi kar sakte. Us goal ki streak 0 hogi.
- Kisi session ka ek required goal miss ho to us session ki combined streak 0 hogi.
- Freeze aur money penalty nahi hai.
- Kai aur Ignis kabhi disappear nahi honge.
- Notifications ke liye Settings mein **Enable alerts** press karein. Pehle version mein alerts app khuli/running hone par check hote hain; app band hone par exact alarm guaranteed nahi.
- Real Android home-screen widget is web version mein nahi. Hero card app ke andar widget-style preview hai.
- Data isi phone ke Chrome/browser mein save hota hai. Settings se **Export backup** zaroor karein.

## Agar local computer par chalana ho

1. Node.js LTS install karein: https://nodejs.org
2. Project folder ke address bar mein `cmd` likh kar Enter karein.
3. CMD mein yeh commands chalayein:

```bat
npm install
npm run dev
```

4. Jo `localhost` link CMD mein aaye usay Chrome mein kholein.

Production build check:

```bat
npm run build
```
