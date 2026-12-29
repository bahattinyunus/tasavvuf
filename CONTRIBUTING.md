# Katkı ve Doğrulama Rehberi (`CONTRIBUTING.md`)

`tasavvuf`, kaynak-odaklı, karşılaştırmalı ve kronolojik bir açık araştırma deposudur. Bu depoya katkı sunarken aşağıdaki editoryal ve metodolojik ilkelerin gözetilmesi beklenir.

---

## 1. Kaynak Sadakati ve Alıntı Doğrulama

- Her alıntı ve temel iddia için mümkün olduğunca **müellif adı**, **eser adı** ve varsa **bab / bölüm / beyit / sayfa** bilgisi verilmelidir.
- Sosyal medyada yaygın olarak dolaşan ancak klasik kaynaklarda teyit edilmeyen (apokrif / uydurma) "Mevlânâ", "Yunus Emre" veya "Şems-i Tebrîzî" sözleri depoya **eklenmemelidir**.
- Bir sözün kaynağı kesin olarak doğrulanamıyorsa, bu durum *"menkıbe/şerh geleneğinde atfedilir"* veya *"doğrulanması gerekir"* şeklinde açıkça not edilmelidir.
- Çeviri veya sadeleştirmelerde özgün kavramın Arapça/Farsça/Osmanlıca karşılığı gerektiğinde italik ve parantez içinde korunmalıdır (örn. *fenâ*, *murâkabe*, *hâl*).

## 2. Terminolojik ve Tarihsel Dönem Ayrımı

- **Zühd dönemi (7–8. yy)**, **klasik tedvin ve ekoller dönemi (9–11. yy)**, **kurumsal tarikatlaşma (11–14. yy)**, **felsefi/nazarî irfan** ve **modern/dijital dönem** birbirine karıştırılmamalıdır.
- Bir dönem veya müellifin kavramı (örneğin İbnü'l-Arabî'nin *vahdet-i vücûd*u) daha erken bir döneme (örneğin Hasan-ı Basrî'ye) anakronik olarak yansıtılmamalıdır.
- Kişi adlarının yanında ilk geçtiği yerde vefat tarihi (`ö. ...`) verilmesi tercih edilir.

## 3. Akademik, Nesnel ve Karşılaştırmalı Üslup

- Depo; tek bir tarikatın, cemaatin veya mezhebin savunusu ya da polemik alanı değildir.
- Tarihsel tartışmalar (örn. içsel/dışsal köken tartışması, *sahv–sekr*, *vahdet-i vücûd–vahdet-i şühûd*, modernleşme/tasfiye tartışmaları) farklı tarafların argümanları adil biçimde özetlenerek sunulmalıdır.
- Yargılayıcı veya dogmatik bir dil yerine açıklayıcı, analitik ve kaynaklı bir Türkçe kullanılmalıdır.

## 4. Dizin ve Dosya Disiplini

Yeni bir içerik eklerken ilgili klasör yapısına sadık kalın:

- `01-dunu-tarihce/` — Doğuş, ekoller, tarikatlaşma, nazarî ve edebi irfan
- `02-bugunu-modern-donem/` — Reform, modernite, Batı okumaları ve dijitalleşme
- `03-yarini-gelecek-perspektifi/` — Nörobilim, ekoloji, yapay zeka ve gelecek felsefesi
- `04-alintilar-ve-metin-tenkidi/` — Doğrulanmış alıntılar ve karşılaştırmalı şerhler
- `docs/` — Çatı referans belgeleri (`kronoloji.md`, `kavram-sozlugu.md`, `kaynakca.md`, `okuma-rehberi.md`)
- `data/` — Markdown dosyalarından deterministik olarak üretilen açık JSON veri setleri
- `scripts/` — Veri üretici (`build_atlas_data.py`) ve depo doğrulayıcı (`validate_repo.py`)
- `site/` — Sıfır bağımlılıklı interaktif web atlası

Dosya adlarında küçük harf, Türkçe karaktersiz ASCII ve tire (`-`) kullanılır (örn. `04-vahdet-i-vucud-ve-irfan.md`).

## 5. Pull Request (PR) Kontrol Listesi

Katkı göndermeden önce lütfen aşağıdakileri kontrol edin:

- [ ] Alıntıların ve tarihsel bilgilerin kaynağı belirtildi.
- [ ] Varsa yeni temel kavramlar [`docs/kavram-sozlugu.md`](./docs/kavram-sozlugu.md) dosyasına eklendi.
- [ ] Yeni önemli tarihler/kişiler [`docs/kronoloji.md`](./docs/kronoloji.md) dosyasına işlendi.
- [ ] Yeni kullanılan eserler [`docs/kaynakca.md`](./docs/kaynakca.md) ve gerekirse [`docs/okuma-rehberi.md`](./docs/okuma-rehberi.md) dosyasına eklendi.
- [ ] `python scripts/build_atlas_data.py` çalıştırılarak `data/` ve `site/atlas-bundle.js` güncellendi.
- [ ] `python scripts/validate_repo.py` hatasız geçti.
- [ ] Tüm göreli Markdown bağlantıları (`./` ve `../`) geçerli ve çalışıyor.
- [ ] Metinde yazım, imla ve Markdown biçimlendirme hatası bulunmuyor.
