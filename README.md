# 🌿 `tasavvuf` — Tasavvuf Araştırma, Kronoloji ve İrfan Arşivi

> *"Gönül bir aynadır; tozunu silersen içindeki hakikat görünür. Söz kalpten çıkarsa kalbe ulaşır, dilden çıkarsa kulağın ötesine geçmez."*

**`tasavvuf`**, İslam düşüncesinin ahlaki, psikolojik, epistemolojik ve bâtınî damarını **dünü, bugünü ve yarını** ekseninde inceleyen açık araştırma ve dokümantasyon deposudur. Bu depo; tek bir tarikatın savunusu, mezhepsel polemik sahası veya kaynağı belirsiz alıntı kolajı değildir. Aksine; **kronolojik, kaynak-odaklı, metin tenkidine açık ve karşılaştırmalı** bir çalışma alanı olarak kurgulanmıştır.

Temel araştırma sorusu şudur: **Tasavvuf ne zaman ve nasıl başladı, hangi tarihsel kırılmalardan geçerek kurumsallaştı, modern sekülerleşme ve dijital kültürde nasıl dönüştü ve gelecekte (nörobilim, ekoloji, yapay zeka ve insan felsefesi karşısında) hangi epistemolojik karşılığı üretebilir?**

---

## 🧭 İçindekiler

1. [Mimari ve Dizin Yapısı](#-mimari-ve-dizin-yapısı)
2. [Dünü: Doğuş, Köken Tartışması ve Klasik İnşa](#-dünü-doğuş-köken-tartışması-ve-klasik-inşa)
   - [Ne Zaman ve Nasıl Başladı? (Zühd & Sûfî Eşiği)](#ne-zaman-ve-nasıl-başladı-zühd--sûfî-eşiği)
   - [İçsel Kaynaklar mı, Dışsal Etkileşimler mi?](#içsel-kaynaklar-mı-dışsal-etkileşimler-mi)
   - [Bağdat, Horasan ve Tarikatlaşma Çağı](#bağdat-horasan-ve-tarikatlaşma-çağı)
   - [Ontolojik ve Edebi Zirve](#ontolojik-ve-edebi-zirve)
3. [Bugünü: Modernite, Sekülerleşme ve Dijital Tasavvuf](#-bugünü-modernite-sekülerleşme-ve-dijital-tasavvuf)
4. [Yarını: Epistemoloji, Nörobilim, Ekoloji ve Yapay Zeka](#-yarını-epistemoloji-nörobilim-ekoloji-ve-yapay-zeka)
5. [Dönemler ve Dönüşüm Matrisi](#-dönemler-ve-dönüşüm-matrisi)
6. [İlim, Marifet ve İrfan Ayrımı](#-ilim-marifet-ve-irfan-ayrımı)
7. [Temel Istılahlar (Kavram Haritası)](#-temel-istılahlar-kavram-haritası)
8. [Seçkin Alıntılar ve Kısa Şerh Notları](#-seçkin-alıntılar-ve-kısa-şerh-notları)
9. [Klasik ve Akademik Kaynakça](#-klasik-ve-akademik-kaynakça)
10. [Açık Veri, Doğrulama ve İnteraktif Web Atlası](#-açık-veri-doğrulama-ve-interaktif-web-atlası)
11. [Katkı, Doğrulama ve Atıf Protokolü](#-katkı-doğrulama-ve-atıf-protokolü)

---

## 🗂️ Mimari ve Dizin Yapısı

```text
tasavvuf/
├── README.md
├── LICENSE
├── CONTRIBUTING.md
├── .gitignore
├── 01-dunu-tarihce/
│   ├── 01-zuht-ve-ilk-nuveler.md
│   ├── 02-bagdat-horasan-ekolleri.md
│   ├── 03-tarikatlasma-ve-tekkeler.md
│   ├── 04-vahdet-i-vucud-ve-irfan.md
│   ├── 05-anadolu-osmanli-irfani-ve-sanat.md
│   ├── 06-kadin-sufiler-ve-irfan.md
│   └── 07-kuresel-cografyalar-magrib-afrika-guney-asya.md
├── 02-bugunu-modern-donem/
│   ├── 01-reform-ve-tasfiye-tartismalari.md
│   ├── 02-kuresellesme-ve-bati-okumalari.md
│   └── 03-dijital-cemaat-ve-algoritmik-zikir.md
├── 03-yarini-gelecek-perspektifi/
│   ├── 01-bilissel-bilimler-ve-tefekkur.md
│   ├── 02-ekolojik-etik-ve-emanet.md
│   └── 03-yapay-zeka-insan-i-kamil-ve-bilinc.md
├── 04-alintilar-ve-metin-tenkidi/
│   ├── klasik-divan-ve-risaleler.md
│   ├── apokrif-sozler-ve-vaka-analizleri.md
│   └── karsilastirmali-serhler.md
├── docs/
│   ├── kronoloji.md
│   ├── ekoller-ve-tarikatlar.md
│   ├── kavram-sozlugu.md
│   ├── kaynakca.md
│   └── okuma-rehberi.md
├── data/                # Markdown'dan deterministik üretilen JSON veri setleri
├── scripts/
│   ├── build_atlas_data.py
│   ├── validate_repo.py
│   └── test_atlas.py
├── site/                # Sıfır bağımlılıklı interaktif web atlası
│   ├── index.html
│   ├── styles.css
│   ├── app.js
│   └── atlas-bundle.js
└── .github/             # CI doğrulama, GitHub Pages ve şablonlar
```

### Hızlı Gezinti Tablosu

| Modül | Odak Alanı | Dosyalar |
| :--- | :--- | :--- |
| **Dünü** | Zühd dönemi, Bağdat–Horasan, tarikatlaşma, irfan, Anadolu–Osmanlı, kadın sûfîler ve küresel coğrafyalar | [01-zuht-ve-ilk-nuveler.md](./01-dunu-tarihce/01-zuht-ve-ilk-nuveler.md) · [02-bagdat-horasan-ekolleri.md](./01-dunu-tarihce/02-bagdat-horasan-ekolleri.md) · [03-tarikatlasma-ve-tekkeler.md](./01-dunu-tarihce/03-tarikatlasma-ve-tekkeler.md) · [04-vahdet-i-vucud-ve-irfan.md](./01-dunu-tarihce/04-vahdet-i-vucud-ve-irfan.md) · [05-anadolu-osmanli-irfani-ve-sanat.md](./01-dunu-tarihce/05-anadolu-osmanli-irfani-ve-sanat.md) · [06-kadin-sufiler-ve-irfan.md](./01-dunu-tarihce/06-kadin-sufiler-ve-irfan.md) · [07-kuresel-cografyalar-magrib-afrika-guney-asya.md](./01-dunu-tarihce/07-kuresel-cografyalar-magrib-afrika-guney-asya.md) |
| **Bugünü** | Reform ve tasfiye tartışmaları, küreselleşme, Batı okumaları ve dijital tasavvuf | [01-reform-ve-tasfiye-tartismalari.md](./02-bugunu-modern-donem/01-reform-ve-tasfiye-tartismalari.md) · [02-kuresellesme-ve-bati-okumalari.md](./02-bugunu-modern-donem/02-kuresellesme-ve-bati-okumalari.md) · [03-dijital-cemaat-ve-algoritmik-zikir.md](./02-bugunu-modern-donem/03-dijital-cemaat-ve-algoritmik-zikir.md) |
| **Yarını** | Bilişsel bilimler, ekolojik etik, yapay zeka ve insan-ı kâmil felsefesi | [01-bilissel-bilimler-ve-tefekkur.md](./03-yarini-gelecek-perspektifi/01-bilissel-bilimler-ve-tefekkur.md) · [02-ekolojik-etik-ve-emanet.md](./03-yarini-gelecek-perspektifi/02-ekolojik-etik-ve-emanet.md) · [03-yapay-zeka-insan-i-kamil-ve-bilinc.md](./03-yarini-gelecek-perspektifi/03-yapay-zeka-insan-i-kamil-ve-bilinc.md) |
| **Metin Tenkidi** | Doğrulanmış klasik alıntılar, apokrif söz vakaları ve karşılaştırmalı şerhler | [klasik-divan-ve-risaleler.md](./04-alintilar-ve-metin-tenkidi/klasik-divan-ve-risaleler.md) · [apokrif-sozler-ve-vaka-analizleri.md](./04-alintilar-ve-metin-tenkidi/apokrif-sozler-ve-vaka-analizleri.md) · [karsilastirmali-serhler.md](./04-alintilar-ve-metin-tenkidi/karsilastirmali-serhler.md) |
| **Referans** | Kronoloji, ekoller/tarikatlar atlası, kavram sözlüğü, kaynakça ve kademeli okuma rehberi | [kronoloji.md](./docs/kronoloji.md) · [ekoller-ve-tarikatlar.md](./docs/ekoller-ve-tarikatlar.md) · [kavram-sozlugu.md](./docs/kavram-sozlugu.md) · [kaynakca.md](./docs/kaynakca.md) · [okuma-rehberi.md](./docs/okuma-rehberi.md) |

---

## 📜 Dünü: Doğuş, Köken Tartışması ve Klasik İnşa

### Ne Zaman ve Nasıl Başladı? (Zühd & Sûfî Eşiği)

Tasavvufun başlangıcı tek bir tarihe, tek bir fermana veya tek bir kurucu isme indirgenemez. Tarihsel ve metinsel açıdan süreç üç ana evrede okunur:

1. **Zühd Çekirdeği (7. Yüzyılın Son Çeyreği – 8. Yüzyıl):** Hz. Muhammed ve Dört Halife döneminin sade idaresinden Emevîlerle birlikte fetih servetine, saray protokolüne ve iç savaş travmalarına (Cemel, Sıffîn, Kerbelâ) geçiş; bazı seçkinlerde dünyaya karşı mesafe, sadeleşme ve muhasebe bilinci doğurdu. Bu ilk evrede vurgu "tasavvuf" teriminden ziyade *zühd*, *havf*, *recâ* ve *tefekkür* eksenindeydi.
2. **"Sûfî" Adlandırmasının Görünürlüğü (8. Yüzyılın Sonu):** Kelimenin etimolojisi üzerine *sûf* (yün), *safâ* (arılık), *Ashâb-ı Suffe* ve Yunanca *sophia* gibi yorumlar bulunsa da, tarihçilerin ve dilbilimcilerin büyük çoğunluğu kaba yün giyimle dünyevileşmeye tepki veren *sûf* kökünü öncelemektedir.
3. **Psikolojik ve Sistematik Dönüşüm (9. Yüzyıl):** Bağdat ve Horasan çevrelerinde zühd, yalnızca dünyadan el etek çekmek olmaktan çıkıp nefs muhasebesi, kalp hâlleri, makamlar ve marifet merkezli sistematik bir disipline evrildi.

> *"Nefsinle pazarlık etmeden önce onu hesaba çek; çünkü yarınki mîzân, bugünkü gafletin ağırlığını tartmaz."*
>
> — **Hâris el-Muhâsibî** (*er-Riâye li Hukûkillah* çizgisinde muhasebe geleneği)

> *"Bizim bu yolumuz Kitap ve Sünnet ile kayıtlıdır; kim Kur'an'ı bilmez ve hadis yazmazsa, bu yolda kendisine uyulmaz."*
>
> — **Cüneyd-i Bağdâdî** (Bağdat *sahv* ekolünün denge ilkesi)

> *"Yıllarca aradım, nihayet baktım ki O, kendisi arayan, kendisi bulunan ve kendisi bilendir."*
>
> — **Bâyezîd-i Bistâmî** (*Fenâ* ve tevhid tecrübesinin erken işareti)

Detaylı inceleme: [01-zuht-ve-ilk-nuveler.md](./01-dunu-tarihce/01-zuht-ve-ilk-nuveler.md)

### İçsel Kaynaklar mı, Dışsal Etkileşimler mi?

Oryantalist literatürde uzun süre tartışılan *"tasavvuf dışarıdan mı ithal edildi?"* sorusu, günümüz İslam düşüncesi araştırmalarında büyük ölçüde **içsel kurucu zemin + tarihsel komşuluk etkileşimi** dengesinde ele alınır:

- **İçsel Kurucu Zemin:** Kur'an'daki *ihsân*, *tezkiye*, *takvâ*, *zühd* ve *murâkabe* kavramları; hadis literatüründeki ahlak ve kalp tasfiyesi rivayetleri (özellikle Cibrîl hadisi); *Ashâb-ı Suffe*'nin sade hayatı.
- **Tarihsel Etkileşim ve Kavram Dili:** Fetihler ve çeviri hareketleriyle oluşan çok kültürlü ortamda mantık, felsefe, tıp ve edebiyat terimlerinin dolaşımı; özellikle geç klasik dönemde ıstılahların şerh ve tahkim edilmesinde rol oynamıştır.

### Bağdat, Horasan ve Tarikatlaşma Çağı

10–13. yüzyıllar arasında *sahv* (ayıklık) ve *sekr* (vecid/coşku) çizgileri yan yana akar; ribât, hânkâh, zâviye ve tekkeler etrafında âdâb, silsile ve sohbet disiplini kurumsallaşır. Bu dönem aynı zamanda toplumsal dayanışma, meslek ahlakı (fütüvvet/ahilik) ve Anadolu–Balkanlar coğrafyasındaki irşad ağlarının da omurgasını oluşturur.

Detaylı inceleme: [02-bagdat-horasan-ekolleri.md](./01-dunu-tarihce/02-bagdat-horasan-ekolleri.md) · [03-tarikatlasma-ve-tekkeler.md](./01-dunu-tarihce/03-tarikatlasma-ve-tekkeler.md)

### Ontolojik ve Edebi Zirve

Muhyiddin İbnü'l-Arabî ve Sadreddin Konevî ile varlık-merkezli (ontolojik) irfan; Ferîdüddin Attâr, Mevlânâ Celâleddîn Rûmî ve Yunus Emre ile şiir, sembol ve hikmet dili en yüksek kıvamına ulaşır.

> *"Âlemdeki her şey Hakk'ın isimlerinin tecelligâhıdır; göz perdesi kalktığında kesret, vahdetin içinde erir."*
>
> — **Muhyiddin İbnü'l-Arabî** (*Fusûsü'l-Hikem* / *el-Fütûhâtü'l-Mekkiyye* ekseni)

> *"Söz ola kese savaşı, söz ola kestire başı; söz ola ağulu aşı, yağ ile bal ede bir söz."*
>
> — **Yunus Emre** (*Dîvân*, Anadolu irfanının dil ve mana birliği)

> *"Ne kadar anlatırsan anlat, anlattıkların dinleyenin anlayabildiği kadardır."*
>
> — **Mevlânâ Celâleddîn Rûmî** (*Mesnevî* hikmet geleneği)

> *"İlim bir noktaydı, onu cahiller çoğalttı; irfan ise o noktanın merkezine inmektir."*
>
> — **Tasavvufi hikmet geleneğinde nakledilen özlü söz** (şerh literatürü)

Detaylı inceleme: [04-vahdet-i-vucud-ve-irfan.md](./01-dunu-tarihce/04-vahdet-i-vucud-ve-irfan.md) · [05-anadolu-osmanli-irfani-ve-sanat.md](./01-dunu-tarihce/05-anadolu-osmanli-irfani-ve-sanat.md) · [06-kadin-sufiler-ve-irfan.md](./01-dunu-tarihce/06-kadin-sufiler-ve-irfan.md)

### Tarihsel Akış Özeti

```mermaid
flowchart LR
    A["Zühd Çağı\n(7-8. yy)"] --> B["Bağdat & Horasan\n(9-11. yy)"]
    B --> C["Tarikatlaşma & İrfan\n(11-15. yy)"]
    C --> D["Anadolu & Osmanlı\n(13-19. yy)"]
    D --> E["Modernite & Dijital\n(20-21. yy)"]
    E --> F["Nörobilim · Ekoloji\n& Yapay Zeka"]
```

---

## 🏙️ Bugünü: Modernite, Sekülerleşme ve Dijital Tasavvuf

Modern çağda tasavvuf; ulus-devletlerin hukuki ve kurumsal düzenlemeleri, pozitivist/analitik bilim dili ve küresel medya ekonomisi arasında çok katmanlı bir sınavdan geçmektedir:

- **Kurumsal Dönüşüm ve Taşınma:** Tekke ve zaviyelerin tarihsel işlevinin değişmesiyle birlikte mirasın vakıflar, kültür merkezleri, yayınevleri, okuma halkaları ve akademik kürsüler üzerinden aktarılması.
- **Küresel Estetik ve Seçmeci Tüketim:** Batı'da şiir, ney, sema ve *mindfulness* başlıklarıyla görünürleşen motiflerin zaman zaman bağlamından koparak "yaşam tarzı" ürününe indirgenmesi.
- **Dijital Cemaat ve Algoritmik Zikir:** Canlı yayın sohbetleri, kısa alıntı kartları ve dijital tesbih/hatim uygulamaları; erişimi genişletirken sohbet–mahremiyet–edep ve mürşid–mürîd dengesinde yeni kırılganlıklar üretmektedir.

> *"Asır değişir, üslup değişir; ama insanın içindeki eksiklik duygusu aynı kalır. Şekil modernize olur, mana imtihanı sürer."*
>
> — Modern tasavvuf sosyolojisi okumalarında özetlenen temel tespit

Detaylı inceleme: [01-reform-ve-tasfiye-tartismalari.md](./02-bugunu-modern-donem/01-reform-ve-tasfiye-tartismalari.md) · [02-kuresellesme-ve-bati-okumalari.md](./02-bugunu-modern-donem/02-kuresellesme-ve-bati-okumalari.md) · [03-dijital-cemaat-ve-algoritmik-zikir.md](./02-bugunu-modern-donem/03-dijital-cemaat-ve-algoritmik-zikir.md)

---

## 🔮 Yarını: Epistemoloji, Nörobilim, Ekoloji ve Yapay Zeka

Gelecekte tasavvufun canlı kalması, yalnızca geçmiş metinlerin korunmasına değil; çağın en sert yapısal sorularına ahlaki ve epistemolojik karşılık verip verememesine bağlıdır:

1. **Bilişsel Bilimler ve Murâkabe:** Dikkat ekonomisinin parçalanmış zihinlerine karşı *huşû*, *zikir* ve *nefs muhasebesinin* psikolojik ve nörobiyolojik karşılıklarının disiplinlerarası incelenmesi.
2. **Ekolojik Etik ve Emanet Bilinci:** Kaynak ve iklim krizinde "doğayı fethetmek" yerine *hilâfet*, *emânet* ve *mîzân* sorumluluğunu merkeze alan bir irfan ahlakı.
3. **Yapay Zeka, Simülasyon ve İnsan-ı Kâmil:** Makinelerin dil ve örüntü üretebildiği bir çağda bilincin, niyetin, vecdin, tövbenin ve ahlaki sorumluluğun indirgenemezliğini savunan yeni bir insan felsefesi.

> *"Makine hesaplar, model tahmin eder; ama yanmak, tövbe etmek ve kendini aşmak insanın sırrıdır."*
>
> — Repo perspektifi: Gelecekte irfan ile veri arasındaki sınır hattı

Detaylı inceleme: [01-bilissel-bilimler-ve-tefekkur.md](./03-yarini-gelecek-perspektifi/01-bilissel-bilimler-ve-tefekkur.md) · [02-ekolojik-etik-ve-emanet.md](./03-yarini-gelecek-perspektifi/02-ekolojik-etik-ve-emanet.md) · [03-yapay-zeka-insan-i-kamil-ve-bilinc.md](./03-yarini-gelecek-perspektifi/03-yapay-zeka-insan-i-kamil-ve-bilinc.md)

---

## 📊 Dönemler ve Dönüşüm Matrisi

| Boyut | Dünü (Zühd & Klasik) | Bugünü (Modern & Dijital) | Yarını (Gelecek Ufku) |
| :--- | :--- | :--- | :--- |
| **Merkez Mekân** | Ribât, tekke, zâviye, halka | Kültür merkezi, dernek, yayın, ekran | Hibrit ağlar, açık arşivler, etik laboratuvarlar |
| **Aktarım Biçimi** | Sohbet, icâzet, şifâhî/yazma metin | Podcast, sosyal akış, akademik makale | Anlamsal külliyatlar, karşılaştırmalı simülasyon |
| **Temel Gerilim** | Zâhir–bâtın / şeriat–hakikat dengesi | Kurumsallık–piyasa / otantiklik–popülerlik | Veri–mana / zeka–hikmet / hız–sükûnet |
| **İnsan Tasavvuru** | Sâlik, mürîd, insan-ı kâmil | Birey, arayan özne, izleyici | Sorumlu fail, ekolojik emanetçi |

Dönemsel kırılma noktalarının tam listesi için: [docs/kronoloji.md](./docs/kronoloji.md)

---

## 🧠 İlim, Marifet ve İrfan Ayrımı

- **İlim:** Akıl, gözlem, deney ve yöntemle kurulan sistematik bilgi; ölçülür, sınıflandırılır ve aktarılır.
- **Marifet:** Tanıma ve kavrama boyutu; özellikle tasavvufta varlığın ve Yaratıcı'nın eserleri üzerinden sezilen bilme.
- **İrfan:** Bu bilginin kalp, tefekkür ve hâl ile olgunlaşmış hali; kuru malumat yerine basiret, edep ve sorumluluk üretir.

> *"İlim kendini bilmektir; sen kendini bilmezsen, ya nice okumaktır."* — **Yunus Emre**

---

## 🧩 Temel Istılahlar (Kavram Haritası)

- **Zühd:** Dünyanın geçiciliğini idrak ederek kalbi *mâsivâ*ya bağlamama tavrı.
- **Takvâ & İhsân:** Korunma bilinci ile Allah'ı görüyormuşçasına derinlikli amel.
- **Murâkabe & Muhâsebe:** İç dünyanın anlık takibi ve amel/niyet denetimi.
- **Fenâ & Bekâ:** Benlik perdelerinin erimesi ve hakikatle kalıcı diriliş.
- **Marifet & Hikmet:** Malumatın ötesinde varlığın iç yüzünü kavrayan irfan.

Alfabetik ve kapsamlı kavram sözlüğü için: [docs/kavram-sozlugu.md](./docs/kavram-sozlugu.md)

---

## ✒️ Seçkin Alıntılar ve Kısa Şerh Notları

> *"Bilgi perdedir; perde kalkınca hakikat görünür."*
>
> — **Şerh notu:** Burada reddedilen şey sistematik ilim değil, ilmin kibire ve "bildim" yanılgısına dönüşmesidir.

> *"İnsanın en büyük yolculuğu, kendi içindeki karanlığa indiğinde başlar."*
>
> — **Şerh notu:** *Seyr-i sülûk*un dış mekânlardan önce içsel sorumlulukla başladığını hatırlatır.

Doğrulanmış klasik alıntılar, apokrif söz ayıklama kılavuzu ve karşılaştırmalı şerhler için:
- [04-alintilar-ve-metin-tenkidi/klasik-divan-ve-risaleler.md](./04-alintilar-ve-metin-tenkidi/klasik-divan-ve-risaleler.md)
- [04-alintilar-ve-metin-tenkidi/karsilastirmali-serhler.md](./04-alintilar-ve-metin-tenkidi/karsilastirmali-serhler.md)

---

## 📚 Klasik ve Akademik Kaynakça

- **Klasik El Kitapları:** Kelâbâzî (*et-Taarruf*), Serrâc (*el-Lüma'*), Kuşeyrî (*er-Risâle*), Hücvirî (*Keşfü'l-Mahcûb*), Gazzâlî (*İhyâü Ulûmi'd-Dîn*).
- **İrfan & Edebiyat:** İbnü'l-Arabî, Mevlânâ Celâleddîn Rûmî, Yunus Emre, Ferîdüddin Attâr, Abdurrahman Câmî.
- **Modern & Akademik İncelemeler:** Annemarie Schimmel, William C. Chittick, Alexander Knysh, Ahmet Yaşar Ocak, Mustafa Kara, Süleyman Uludağ.

Tam ve kategorize edilmiş bibliyografya için: [docs/kaynakca.md](./docs/kaynakca.md)

---

## 🌐 Açık Veri, Doğrulama ve İnteraktif Web Atlası

Bu depo, Markdown belgelerini **tek kaynak (*single source of truth*)** kabul ederek deterministik açık veri setleri (`data/*.json`) ve sıfır bağımlılıklı bir interaktif web atlası (`site/`) üretir.

- **Web Atlasını Açma:** [`site/index.html`](./site/index.html) dosyasını doğrudan tarayıcıda açabilirsiniz (harici sunucu veya kurulum gerekmez). Tam metin bölüm okuyucu (içindekiler, okuma çubuğu, yazı boyutu, atıf kopyalama ve okundu takibi), `Ctrl+K` klavye destekli küresel arama, zaman çizelgesi, **Ekoller & Tarikatlar** karşılaştırma matrisi, A–Z kavram sözlüğü + çalışma kartları (*flashcards*), apokrif söz denetimi ve yerel ilerleme takibi destekli okuma müfredatı içerir.
- **Veri ve Bundle Üretimi:**
  ```bash
  python scripts/build_atlas_data.py
  ```
- **Otomatik Depo Doğrulaması (UTF-8, bağlantılar, çapalar, tablolar ve veri senkronizasyonu):**
  ```bash
  python scripts/validate_repo.py
  ```
- **CI/CD:** GitHub Actions iş akışları (`.github/workflows/`), her push ve PR'da bütünlük kontrollerini çalıştırır ve `site/` dizinini GitHub Pages'e yayınlamaya hazır tutar.

---

## 🛡️ Katkı, Doğrulama ve Atıf Protokolü

1. **Kaynak Sadakati:** Alıntı ve atıflarda müellif, eser adı ve mümkünse bölüm/bab bilgisi belirtilir; bağlam dışı veya uydurma "Mevlânâ/Yunus sözü" dolaşımı ayıklanır.
2. **Terminolojik Ayırım:** Tarihsel zühd dönemi, kurumsal tarikat yapısı ve felsefi irfan ekolleri birbirine karıştırılmaz.
3. **Dizin ve Veri Disiplini:** Yeni metinler ilgili klasöre eklenir; `docs/kronoloji.md`, `docs/kavram-sozlugu.md`, `docs/kaynakca.md` ve `docs/okuma-rehberi.md` eşzamanlı güncellenir; ardından `python scripts/build_atlas_data.py` ve `python scripts/validate_repo.py` çalıştırılır.

Ayrıntılı katkı kuralları için [CONTRIBUTING.md](./CONTRIBUTING.md) dosyasına bakabilirsiniz.

## 📄 Lisans

Bu depo [MIT Lisansı](./LICENSE) altında lisanslanmıştır.
