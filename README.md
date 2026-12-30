# New Year 2027 Surprise Wish 🎆🏮

A responsive, Liquid Glassmorphism New Year 2027 interactive wish experience combining:
1. **Creator Form**: Upload a photo, enter a name for the letter cover, and write a New Year message.
2. **Demo 1 Fireworks**: Tap the firecracker wick → `3 → 2 → 1` golden sparkler countdown → rocket launch → multi-color chrysanthemum & satellite fireworks → golden glitter **"Happy New Year 2027"** → falling golden spark rain reflected over the city skyline & water.
3. **Demo 2 Letter & Sky Lanterns**: Swirling pink wireframe envelope with rose wax seal (`for <Name>`) → opens to reveal your photo & handwritten message → transforms into glowing Sky Lanterns floating upward with your photo.
4. **Shareable Surprise Link**: Generates a unique link (`/w/<id>`). Recipients skip the form and start right at lighting the firecracker!

## Supabase Setup (100% Free Tier)

1. Go to [supabase.com](https://supabase.com) and create a new free project.
2. Open **SQL Editor** in your Supabase Dashboard, paste the contents of `supabase/schema.sql`, and click **Run**.
   - This creates the `wishes` table, enables Row Level Security (RLS), and creates the public `wish-photos` storage bucket with policies.
3. Go to **Project Settings → Data API / API Keys**, and copy:
   - **Project URL**
   - **anon / public key**
4. Create a `.env` file in the root directory (copy `.env.example`):

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_SUPABASE_BUCKET=wish-photos
```

5. Restart the dev server (`npm run dev`).
