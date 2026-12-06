# AI Video Training

Next.js + Supabase + DaliPay + Vercel starter project. **Malipo yanafuatiliwa kwa Status Polling API pekee; project hii haitumii webhook.**

## 1. Install
```bash
npm install
cp .env.example .env.local
```

Jaza `.env.local` kwa taarifa za Supabase na DaliPay. Usipandishe `.env.local` GitHub.

## 2. Supabase
1. Tengeneza Supabase project.
2. Fungua SQL Editor na uendeshe `supabase/schema.sql`.
3. Kwenye Authentication > Providers > Email, washa Email.
4. Kwa majaribio unaweza kuzima email confirmation. Kwa production weka SMTP na email confirmation.
5. Baada ya deployment, ongeza domain ya Vercel kwenye Authentication > URL Configuration.

## 3. DaliPay (bila webhook)
Weka environment variables hizi kwenye Vercel Project Settings > Environment Variables:
- `DALIPAY_BASE_URL`: API base URL sahihi uliyopewa na DaliPay, kwa mfano host ya API inayoishia `/api/v1`.
- `DALIPAY_PUBLIC_KEY`
- `DALIPAY_SECRET_KEY`

Mfumo huu hutumia API mbili tu:
- `POST /collections` kuanzisha ombi la malipo.
- `GET /collections/{uuid}/status` kuuliza hali ya malipo.

Baada ya mwanafunzi kubonyeza LIPA SASA, tovuti huangalia status kila sekunde 5 hadi dakika 3. Status ikiwa `success`, malipo hufinalishwa kwenye Supabase na mwanafunzi hupelekwa dashboard. Status ikiwa `failed`, mwanafunzi huarifiwa. Mwanafunzi anaweza pia kubonyeza **Angalia malipo tena**. Hakuna webhook route, callback secret, wala hatua ya kusajili webhook kwenye DaliPay.

**Muhimu:** Tumia DaliPay test credentials kwanza. Live credentials zinaweza kuanzisha ombi halisi la malipo kwenye simu. Hakikisha endpoint, headers, request body na majibu ya API vinaendana na nyaraka za akaunti yako ya DaliPay kabla ya kutumia live.

## 4. Run locally
```bash
npm run dev
```
Fungua `http://localhost:3000`.

## 5. Deploy to Vercel
1. Push folder hili kwenye GitHub repository.
2. Import repository hiyo kwenye Vercel.
3. Weka environment variables kutoka `.env.example` kwenye Vercel.
4. Deploy.
5. Weka `NEXT_PUBLIC_SITE_URL` kuwa URL ya tovuti yako.

## 6. Kabla ya uzinduzi
- Badilisha bei na maelezo ya packages kwenye Supabase `packages` table.
- Weka `training_groups` row kwa kila package pamoja na WhatsApp invite link. Usiiweke link ya group moja kwa moja kwenye frontend.
- Ongeza admin dashboard na role checks za server kabla ya kuruhusu wafanyakazi kubadilisha packages, bei au group links.
- Sanidi Supabase Auth email confirmation na password recovery.
- WhatsApp group link inaoneshwa kwenye dashboard baada ya server kuthibitisha kuwa mwanafunzi ana subscription hai.
- Ongeza rate limiting na request logging kwenye payment endpoints.

## Hali ya project
Huu ni mwanzo wa mfumo (starter), si mfumo uliothibitishwa kuwa tayari kwa production. Unahitaji kuweka credentials zako, kuthibitisha DaliPay API details, kujaribu malipo ya test, kuweka WhatsApp group links na kukamilisha admin dashboard kabla ya uzinduzi.
