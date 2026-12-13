# Query Form - Telegram Mini App (Vercel)

## Deploy (5 steps)
1. Is folder ko GitHub repo me push karo, phir Vercel me "Add New > Project" se import karo (ya Vercel CLI se `vercel --prod`).
2. Vercel > Storage > Marketplace > **Upstash Redis** add karo aur project se connect karo (free plan chalega). Isse database ke env vars khud set ho jate hain.
3. Vercel > Settings > Environment Variables me ye daalo:
   - `BOT_TOKEN`  = tumhare bot ka token
   - `ADMIN_PASSWORD` = apna admin password (nahi daloge to default `Zyndx@7391` chalega, isko badal dena)
4. Redeploy karo.
5. BotFather > tumhara bot > Bot Settings > Menu Button (ya /newapp) me Vercel ka URL daalo: `https://tumhara-domain.vercel.app`

## Admin panel
`https://tumhara-domain.vercel.app/admin`  -> password daalo.
Yahan se store name, SECURE wala text, logo badlo aur saari queries dekho.
