# İzinci Planlama kurulumu (GitHub Pages + Supabase)

## Supabase (proje ve tablo hazır: izinci-planlama)
1. Erişim: `public.yetkili()` işlevinde giriş e-postan tanımlı olmalı (`supabase.sql`).
   Depodaki dosyada e-posta yazılı değildir.
2. Authentication → Users → Add user → aynı e-posta, kendi belirlediğin güçlü şifre,
   "Auto Confirm User" işaretli.
3. Authentication → Sign In / Providers → "Allow new users to sign up" kapalı.

## GitHub Pages
Settings → Pages → Deploy from a branch → `main`, `/ (root)` → Save.

## İlk açılış
Claude'daki sitede Kayıtlar → Yedek indir. Yeni adreste giriş yap, o dosyayı seç.
Geçtikten sonra yalnızca yeni adresi kullan; iki site ayrı veri tutar.

## Bakım
- Haftada bir: Kayıtlar → Yedek indir. Yedek dosyasını GitHub'a YÜKLEME (personel bilgisi içerir).
- Ücretsiz Supabase projesi 7 gün az kullanılırsa duraklar; panelden Resume project.
