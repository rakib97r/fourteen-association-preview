# সদস্যদের লগইন: অস্থায়ী পাসওয়ার্ড ব্যবস্থা

## কীভাবে কাজ করবে
- কোষাধ্যক্ষ সদস্য ব্যবস্থাপনা থেকে সদস্যের প্রোফাইল খুলে অস্থায়ী পাসওয়ার্ড তৈরি বা রিসেট করবেন।
- প্রতিটি অনুরোধে সার্ভার আলাদা শক্তিশালী অস্থায়ী পাসওয়ার্ড তৈরি করবে। পাসওয়ার্ডটি কোষাধ্যক্ষের স্ক্রিনে একবার দেখানো হবে।
- সদস্য নিবন্ধিত ইমেইল ও অস্থায়ী পাসওয়ার্ড দিয়ে লগইন করবেন।
- প্রথম লগইনেই নিজের অন্তত ১০ অক্ষরের পাসওয়ার্ড সেট না করা পর্যন্ত ড্যাশবোর্ড খুলবে না।
- সদস্য অ্যাপ সেটিংস থেকেও পরে পাসওয়ার্ড পরিবর্তন করতে পারবেন। লগইন স্ক্রিনে ইমেইল দিয়ে পাসওয়ার্ড রিসেট লিংক চাওয়ার সুবিধাও আছে।

## একবারের Supabase সেটআপ
1. প্রথমে Supabase SQL Editor-এ `supabase/migrations/20261226_v10_force_password_change_gate.sql` ফাইলের সম্পূর্ণ SQL একবার রান করো। এতে অস্থায়ী পাসওয়ার্ড পরিবর্তন না করা পর্যন্ত সদস্যের প্রোফাইল ডেটা RLS স্তরেও বন্ধ থাকবে।
2. Supabase Dashboard → Authentication → Sign In / Providers (বা User Signups) এ গিয়ে Allow new users to sign up বন্ধ করো। এতে সাধারণ সদস্যরা নিজেরা সাইন-আপ করতে পারবে না; অ্যাডমিন API দিয়ে তৈরি অ্যাকাউন্ট চালু থাকবে।
3. Supabase Dashboard → Edge Functions → Deploy a new function → Via Editor নির্বাচন করো।
4. Function name দাও: member-account-admin।
5. এই রিপোজিটরির supabase/functions/member-account-admin/index.ts ফাইলের সম্পূর্ণ কোড Editor-এ পেস্ট করে Deploy করো।
6. Function Secrets-এ SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY সেট আছে কি না নিশ্চিত করো। Supabase সাধারণত প্রথম দুটি সরবরাহ করে; service role key কেবল Edge Function secret-এ থাকবে। এটি কখনো অ্যাপ, GitHub Pages বা কারও সঙ্গে শেয়ার করবে না।
7. Authentication → URL Configuration-এ Site URL / Redirect URLs-এ https://rakib97r.github.io/fourteen-association-preview/ যোগ করো, যাতে পাসওয়ার্ড রিসেট লিংক Preview অ্যাপে ফিরে আসে।

## গুরুত্বপূর্ণ
- SQL migration v10 একবার চালাতে হবে; app_metadata.must_change_password দিয়ে প্রথম লগইন নিয়ন্ত্রণ ও RLS-এ সদস্য প্রোফাইল প্রবেশ বন্ধ করা হয়।
- কোষাধ্যক্ষের Supabase profile role অবশ্যই treasurer হতে হবে।
- পুরোনো self-signup দিয়ে তৈরি অ্যাকাউন্ট মুছে ফেলা বা সবার পাসওয়ার্ড একসঙ্গে বদলানো হয় না। কোনো সদস্যের পাসওয়ার্ড প্রয়োজন হলে তার প্রোফাইল থেকে আলাদাভাবে reset করতে হবে।
- অস্থায়ী পাসওয়ার্ড একবার দেখানোর পর আবার দেখা যাবে না। হারালে নতুনটি reset করতে হবে।
