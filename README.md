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
3. Kwenye Authentication > Providers > Phone, washa Phone provider.
4. Zima Confirm phone ikiwa unataka akaunti ifunguke mara moja na SMS ya karibu itumwe baada ya usajili. Hakikisha unaelewa kuwa namba hazitathibitishwa na OTP wakati wa usajili.
5. Hakikisha SMS provider ya Supabase imewekwa ikiwa unawasha uthibitisho wa simu; mfumo huu wa sasa hautekelezi hatua ya kuingiza OTP.
6. Ikiwa mradi tayari una database, endesha `supabase/phone_signup_east_africa_migration.sql` kabla ya deploy.
7. Baada ya deployment, ongeza domain ya Vercel kwenye Authentication > URL Configuration.

## 3. DaliPay (bila webhook)
Weka environment variables hizi kwenye Vercel Project Settings > Environment Variables:
- `DALIPAY_BASE_URL`: Base URL ya gateway yako ya mfanyabiashara uliyopewa na DaliPay, ikiishia `/api/v1`. **Usitumie** `https://dalipay.co.tz/documentation`; hiyo ni tovuti ya nyaraka tu. Nyaraka za umma hazionyeshi host halisi ya gateway yako.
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
- Sanidi Supabase Phone Auth. Uthibitisho wa simu lazima uzimwe ili signup itoe session mara moja; vinginevyo ongeza mtiririko wa OTP kabla ya uzinduzi.
- WhatsApp group link inaoneshwa kwenye dashboard baada ya server kuthibitisha kuwa mwanafunzi ana subscription hai.
- Ongeza rate limiting na request logging kwenye payment endpoints.

## Hali ya project
Huu ni mwanzo wa mfumo (starter), si mfumo uliothibitishwa kuwa tayari kwa production. Unahitaji kuweka credentials zako, kuthibitisha DaliPay API details, kujaribu malipo ya test, kuweka WhatsApp group links na kukamilisha admin dashboard kabla ya uzinduzi.

## Mabadiliko ya mfumo wa usajili na admin
- Mtumiaji anafungua akaunti kwa **Majina Kamili, Nchi ya Afrika Mashariki, Namba ya Simu na Password**. Supabase Phone Auth hutumia namba ya kimataifa (+country code) kuingia; namba na nchi huhifadhiwa kwenye metadata na `avt_profiles`. Baada ya signup yenye session, mfumo hutuma SMS ya karibu kupitia SpringTech. Nchi zilizowekwa: Burundi, DRC, Kenya, Rwanda, Somalia, South Sudan, Tanzania na Uganda. Uwezo wa kutuma SMS kwa nchi zote unategemea coverage ya kimataifa ya akaunti yako ya SpringTech; thibitisha coverage na sender ID kabla ya uzinduzi. Malipo ya DaliPay kwenye code hii bado yameelekezwa kwa namba/mitandao inayokubaliwa na gateway husika.
- Baada ya kuchagua kifurushi, mtumiaji huweka namba ya simu na kuchagua mtandao kisha kubonyeza **LIPA SASA**.
- Majina ya jedwali yametenganishwa kwa kiambishi `avt_` (kwa mfano `avt_profiles`, `avt_packages`, `avt_payments`) ili yasigongane na tables za website nyingine ndani ya Supabase project moja.
- Admin anaweza kuongeza/kufuta video zinazoonekana kwenye eneo la video la ukurasa wa mwanzo na kubadilisha namba ya WhatsApp ya huduma kwa wateja kwenye `/admin`.
- Baada ya kuunda akaunti ya admin, mpe role kwa SQL (badilisha namba ya simu):
```sql
update public.avt_profiles set role='admin'
where phone = '2557XXXXXXXX';
```
- Admin Panel inalinda mabadiliko kwa kuthibitisha role upande wa server. Usimpe mtu mwingine service role key.

## DaliPay - environment variables
Weka `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DALIPAY_BASE_URL`, `DALIPAY_PUBLIC_KEY`, `DALIPAY_SECRET_KEY`, na `NEXT_PUBLIC_SITE_URL` kwenye Vercel. Usitumie `NEXT_PUBLIC_` kwa secret key. Msimbo uliopo unatarajia `POST /collections` na `GET /collections/{uuid}/status`, headers `X-Public-Key` na `X-Secret-Key`, na JSON response yenye `success` na `data.uuid/status`. Thibitisha format hii dhidi ya nyaraka/credentials za DaliPay ulizopewa kabla ya kuweka live; API docs au test credentials hazipo ndani ya ZIP, kwa hiyo integration haiwezi kuitwa imethibitishwa live kwa ukaguzi wa code pekee.

- Video zinaweza kupakiwa moja kwa moja kwenye bucket ya Supabase Storage `avt-training-videos`; SQL hutengeneza bucket na kuruhusu upload kwa akaunti zenye role ya admin pekee.


## DaliPay configuration

Set `DALIPAY_BASE_URL` to the complete Collections endpoint:
`https://app.dalipay.co.tz/api/v1/collections`.

The server sends new collections with `POST` to that URL and checks status with
`GET https://app.dalipay.co.tz/api/v1/collections/{uuid}/status`.
Keep `DALIPAY_PUBLIC_KEY` and `DALIPAY_SECRET_KEY` server-side only; never expose
them through `NEXT_PUBLIC_*` variables or browser code. This integration uses
status polling and does not require a webhook.


## WhatsApp channel ya wanafunzi

Baada ya malipo kuthibitishwa na subscription kuwa active, dashboard inaonyesha
kitufe cha kujiunga na WhatsApp Channel:
https://whatsapp.com/channel/0029Vb9jxkhFsn0WZkhseu0P

Kitufe cha pili kwenye hero ya ukurasa wa mwanzo kimebadilishwa kutoka
"Jifunze zaidi" kuwa "ANZIA HAPA" na kinaelekeza kwenye sehemu ya mafunzo.


### ANZIA HAPA button behavior

The ANZIA HAPA button checks the current signed-in user state:
- Visitors who are not signed in are taken to the registration/login section (`#jiunge`).
- Signed-in users are taken to the package selection section (`#packages`).


## Admin: wanafunzi, notifications na SMS

- Admin panel sasa ina makundi: Not active, TSh 15,000, TSh 30,000 na TSh 50,000. Kundi la malipo linategemea malipo ya mwisho yaliyothibitishwa (`avt_payments.status = success`).
- Admin anaweza kutuma notification kwa akaunti moja au kwa wote.
- Admin anaweza kutuma SMS kwa akaunti moja au wote kupitia SpringTech. `[username]` hubadilishwa kuwa jina la mtumiaji; mfumo hutumia namba ya simu kama username ya msingi ikiwa metadata haipo.
- Sender ID iliyowekwa kwenye mfano wa mazingira ni `SMART EARN`. Hakikisha SpringTech imeidhinisha sender ID hiyo kwenye akaunti yako.
- SMS hutumwa kwa namba ya simu ya profile, au namba ya malipo ya mwisho. Watumiaji ambao hawajawahi kuweka namba ya simu hawataweza kupokea SMS mpaka namba yao ipatikane.
- Weka `SPRINGTECH_API_KEY`, `SPRINGTECH_API_SECRET`, `SPRINGTECH_SENDER_ID=SMART EARN` na `SPRINGTECH_DELIVERY_REPORT_URL` kwenye Vercel Environment Variables. Usitumie `NEXT_PUBLIC_` kwa siri za SpringTech.
- Run `supabase/admin_messaging_migration.sql` kwenye Supabase SQL Editor. Tables zote mpya/zinazotumika za mradi huu zina prefix `avt_`; hakuna Moxera tables zinazoguswa.


## Student dashboard notifications

Admin notifications are displayed at the top of the student dashboard, before the
package/subscription cards, using a green banner. Each notification has a
"NIMESOMA — ONDOA" action. The authenticated user can dismiss only their own
notification; the server verifies the user and deletes that notification from
`avt_notifications`. No database migration is required.


## Automatic welcome SMS after registration

New registrations collect a mobile number, save it in Supabase signup metadata and `avt_profiles`, then trigger a one-time welcome SMS
through the existing SpringTech server integration, using sender ID `SMART EARN`.
The SMS uses the authenticated account's username (phone number by default):

"Habari [username], karibu AI Video Training. Tembelea akaunti yako chagua
Kifurushi unachotaka na Anza Mafunzo Hapo hapo https://aivideotraining.site/"

Run `supabase/signup_welcome_sms_migration.sql` and `supabase/phone_signup_east_africa_migration.sql` in Supabase SQL Editor before deploying. Existing SpringTech variables are reused:
`SPRINGTECH_API_KEY`, `SPRINGTECH_API_SECRET`, `SPRINGTECH_SENDER_ID=SMART EARN`,
and optionally `SPRINGTECH_DELIVERY_REPORT_URL`.

