
export const SALES_CATEGORIES = [
 ['ads','📣','Reklam'],['promo','🏷️','Kampanya ve İndirim'],['display','🧺','Ürün Sergileme'],
 ['ambience','🎵','Mağaza Atmosferi'],['service','🤝','Müşteri Hizmetleri'],['loyalty','💳','Sadakat'],
 ['community','🏡','Mahalle ve Topluluk'],['season','🎉','Mevsim ve Özel Günler'],
 ['upgrade','🛠️','Mağaza Geliştirmeleri'],['supply','📦','Tedarik ve Tasarruf'],
] as const;

export type SalesContext = { id:number; customers:number; queue:number; clockMin:number; day:number; stock:Record<string,number> };
type When = 'morning'|'noon'|'afternoon'|'evening'|'even'|'odd'|'quiet'|'busy'|'full'|'low'|'weekend'|'weekday';
export interface CheckoutRule { type:'two'|'bundle'|'threshold'|'small'|'every'|'flat'|'cheapest'; products?:string[]; value:number; min?:number }
export interface Effects {
 traffic?:number; basket?:number; qty?:number; tolerance?:number; accept?:number; speed?:number; browse?:number;
 demand?:Record<string,number>; extra?:Record<string,number>; discount?:Record<string,number>; allDiscount?:number;
 scan?:number; tip?:number; tipPct?:number; perCustomer?:number; xp?:number; checkout?:CheckoutRule;
 capacity?:number; wholesale?:number; shipping?:number; substitute?:number;
}
export interface SalesMethod {
 id:string; cat:string; icon:string; name:string; cost:number; duration:number; level:number; when?:When; effect:Effects;
}
export interface SalesSave { active:Record<string,{remaining:number;paused?:boolean}>; served:number; spent:number }

export const SALES_METHODS: SalesMethod[] = [{"id":"ads-flyer","cat":"ads","icon":"📄","name":"Kapı Kapı El İlanı","cost":25,"duration":180,"level":1,"effect":{"traffic":20}},{"id":"ads-social","cat":"ads","icon":"📱","name":"Sosyal Medyada Günlük Gönderi","cost":35,"duration":180,"level":1,"effect":{"traffic":15,"demand":{"biskuvi":1.5,"icecek":1.5}}},{"id":"ads-megaphone","cat":"ads","icon":"📢","name":"Öğle Arası Megafon Duyurusu","cost":20,"duration":120,"level":1,"when":"noon","effect":{"traffic":45,"tolerance":-3}},{"id":"ads-banner","cat":"ads","icon":"🪧","name":"Ana Caddeye Büyük Pankart","cost":90,"duration":360,"level":2,"effect":{"traffic":28,"basket":-0.15}},{"id":"ads-newspaper","cat":"ads","icon":"📰","name":"Yerel Gazete İlanı","cost":60,"duration":300,"level":1,"effect":{"traffic":10,"demand":{"manav":1.2},"tolerance":4}},{"id":"ads-radio","cat":"ads","icon":"📻","name":"Yerel Radyoda Ürün Tanıtımı","cost":75,"duration":240,"level":2,"effect":{"traffic":18,"demand":{"kuruyemis":2},"extra":{"kuruyemis":0.25}}},{"id":"ads-video","cat":"ads","icon":"🎬","name":"Kısa Raf Hazırlama Videosu","cost":45,"duration":180,"level":2,"when":"afternoon","effect":{"traffic":30,"demand":{"icecek":2,"biskuvi":2},"basket":0.25}},{"id":"ads-balloon-van","cat":"ads","icon":"🚐","name":"Tanıtım Bisikleti Turu","cost":110,"duration":300,"level":3,"when":"morning","effect":{"traffic":55,"perCustomer":1}},{"id":"ads-window","cat":"ads","icon":"🖼️","name":"Vitrine Fiyat Panosu","cost":55,"duration":300,"level":1,"effect":{"accept":12,"traffic":8,"tolerance":3}},{"id":"ads-recipe","cat":"ads","icon":"🍳","name":"Haftanın Tarif Kartı Reklamı","cost":40,"duration":240,"level":1,"effect":{"demand":{"makarna":2.5,"manav":1.5},"basket":0.2}},{"id":"ads-maplisting","cat":"ads","icon":"🗺️","name":"Harita Uygulamasına Market Kaydı","cost":180,"duration":0,"level":3,"effect":{"traffic":10}},{"id":"ads-sponsorship-post","cat":"ads","icon":"✍️","name":"Mahalle Yorum Köşesi","cost":30,"duration":240,"level":2,"when":"quiet","effect":{"traffic":65}},{"id":"promo-two-bread","cat":"promo","icon":"🥖","name":"2 Ekmek Al 1 Ekmek Öde","cost":15,"duration":180,"level":1,"effect":{"demand":{"ekmek":3},"extra":{"ekmek":1},"checkout":{"type":"two","products":["ekmek"],"value":100},"traffic":20,"basket":0.3}},{"id":"promo-three-biscuit","cat":"promo","icon":"🍪","name":"3 Bisküvi Al, En Ucuzu Yarı Fiyat","cost":25,"duration":180,"level":1,"effect":{"demand":{"biskuvi":2.5},"extra":{"biskuvi":1.5},"checkout":{"type":"two","products":["biskuvi"],"value":50}}},{"id":"promo-breakfast","cat":"promo","icon":"🥛","name":"Kahvaltı Paketi","cost":30,"duration":240,"level":1,"when":"morning","effect":{"demand":{"ekmek":1.5,"sut":1.5},"checkout":{"type":"bundle","products":["ekmek","sut"],"value":12},"traffic":25,"basket":0.25}},{"id":"promo-dinner","cat":"promo","icon":"🍝","name":"Akşam Yemeği Paketi","cost":35,"duration":240,"level":1,"when":"evening","effect":{"demand":{"makarna":1.5,"manav":1.5},"checkout":{"type":"bundle","products":["makarna","manav"],"value":12},"traffic":25,"basket":0.25}},{"id":"promo-happy","cat":"promo","icon":"🥤","name":"Serin Saat İndirimi","cost":20,"duration":180,"level":1,"when":"afternoon","effect":{"traffic":20,"discount":{"icecek":15,"su5l":10},"demand":{"icecek":1.5,"su5l":1}}},{"id":"promo-coupon150","cat":"promo","icon":"🎟️","name":"150 TL Üstüne 15 TL Kupon","cost":30,"duration":240,"level":1,"effect":{"traffic":12,"checkout":{"type":"threshold","min":150,"value":15},"basket":0.35}},{"id":"promo-coupon300","cat":"promo","icon":"💳","name":"Büyük Alışveriş Kuponu","cost":50,"duration":240,"level":2,"effect":{"basket":0.7,"checkout":{"type":"threshold","min":300,"value":35},"traffic":5}},{"id":"promo-small","cat":"promo","icon":"🪙","name":"Küçük Sepete İndirim","cost":20,"duration":180,"level":1,"effect":{"traffic":25,"checkout":{"type":"small","min":80,"value":10}}},{"id":"promo-third","cat":"promo","icon":"🎁","name":"Her Üçüncü Müşteriye Kupon","cost":35,"duration":240,"level":2,"effect":{"traffic":18,"checkout":{"type":"every","min":3,"value":20}}},{"id":"promo-premium","cat":"promo","icon":"✨","name":"Seçkin Ürün Etiketi","cost":60,"duration":240,"level":2,"effect":{"allDiscount":-6,"traffic":-8,"tolerance":12}},{"id":"promo-clearance","cat":"promo","icon":"📉","name":"Az Kalan Ürünlere Son Fırsat","cost":10,"duration":180,"level":1,"effect":{"discount":{"su5l":12,"kuruyemis":12},"demand":{"su5l":1.8,"kuruyemis":1.8}}},{"id":"promo-cheapest","cat":"promo","icon":"💯","name":"Sepetin En Ucuz Ürünü Yarı Fiyat","cost":55,"duration":180,"level":3,"effect":{"traffic":35,"basket":0.3,"checkout":{"type":"cheapest","value":50}}},{"id":"display-endcap","cat":"display","icon":"🍫","name":"Kasa Yanı Atıştırmalık Standı","cost":35,"duration":240,"level":1,"effect":{"demand":{"biskuvi":1},"extra":{"biskuvi":0.4},"basket":0.15}},{"id":"display-fruit","cat":"display","icon":"🍎","name":"Girişte Meyve Piramidi","cost":45,"duration":240,"level":1,"effect":{"demand":{"manav":3},"traffic":8}},{"id":"display-bakery","cat":"display","icon":"🥖","name":"Sıcak Ekmek Teşhiri","cost":40,"duration":240,"level":1,"when":"morning","effect":{"demand":{"ekmek":3},"traffic":30,"extra":{"ekmek":0.5}}},{"id":"display-pyramid","cat":"display","icon":"🥫","name":"Toplu Makarna Standı","cost":40,"duration":240,"level":1,"effect":{"demand":{"makarna":1},"extra":{"makarna":1}}},{"id":"display-crossing","cat":"display","icon":"🔗","name":"Çapraz Ürün Yerleşimi","cost":70,"duration":300,"level":2,"effect":{"basket":0.6,"browse":-10}},{"id":"display-eyelevel","cat":"display","icon":"👀","name":"Göz Hizasında Kuruyemiş","cost":30,"duration":240,"level":1,"effect":{"demand":{"kuruyemis":1.8},"discount":{"kuruyemis":-4}}},{"id":"display-water","cat":"display","icon":"💧","name":"Ön Cephe Su Paleti","cost":25,"duration":240,"level":1,"effect":{"demand":{"su5l":3},"traffic":10,"qty":-0.1}},{"id":"display-labels","cat":"display","icon":"🏷️","name":"Renkli Raf Yönlendirmeleri","cost":120,"duration":0,"level":2,"effect":{"browse":20,"speed":5}},{"id":"display-fullshelf","cat":"display","icon":"📦","name":"Dolup Taşan Raflar Sunumu","cost":35,"duration":180,"level":1,"when":"full","effect":{"traffic":22,"basket":0.35}},{"id":"display-limited","cat":"display","icon":"⏳","name":"Son Ürün Bildirimi","cost":15,"duration":180,"level":1,"when":"low","effect":{"traffic":30,"speed":15}},{"id":"display-giftwrap","cat":"display","icon":"🎀","name":"Ürünleri Set Halinde Sunma","cost":65,"duration":240,"level":2,"effect":{"qty":0.3,"speed":-5,"tolerance":3}},{"id":"display-healthy","cat":"display","icon":"🥗","name":"Sağlıklı Seçim Köşesi","cost":50,"duration":240,"level":2,"effect":{"demand":{"manav":1.5,"sut":1.2,"su5l":1},"tolerance":5,"discount":{"biskuvi":3}}},{"id":"ambience-calm","cat":"ambience","icon":"🎵","name":"Sakin Fon Müziği","cost":20,"duration":240,"level":1,"effect":{"basket":0.3,"tolerance":4,"speed":-8}},{"id":"ambience-upbeat","cat":"ambience","icon":"🎶","name":"Hareketli Market Müziği","cost":20,"duration":240,"level":1,"effect":{"speed":25,"browse":15,"traffic":8,"basket":-0.15}},{"id":"ambience-light","cat":"ambience","icon":"💡","name":"Parlak Ürün Aydınlatması","cost":50,"duration":300,"level":1,"effect":{"demand":{"manav":1,"kuruyemis":1},"tolerance":6}},{"id":"ambience-warm","cat":"ambience","icon":"🕯️","name":"Sıcak Akşam Aydınlatması","cost":35,"duration":240,"level":1,"when":"evening","effect":{"traffic":30,"tolerance":5}},{"id":"ambience-flowers","cat":"ambience","icon":"🌷","name":"Girişe Canlı Çiçekler","cost":30,"duration":240,"level":1,"effect":{"traffic":12,"tipPct":2}},{"id":"ambience-clean","cat":"ambience","icon":"🧹","name":"Kapsamlı Zemin Temizliği","cost":25,"duration":180,"level":1,"effect":{"traffic":15,"accept":15}},{"id":"ambience-aroma","cat":"ambience","icon":"🌿","name":"Taze Nane Kokusu","cost":25,"duration":180,"level":1,"effect":{"demand":{"icecek":1,"manav":1},"basket":0.2}},{"id":"ambience-cooling","cat":"ambience","icon":"❄️","name":"Yazlık Havalandırma","cost":55,"duration":240,"level":2,"when":"afternoon","effect":{"traffic":25,"basket":0.2,"perCustomer":0.5}},{"id":"ambience-benches","cat":"ambience","icon":"🪑","name":"Dinlenme Bankı","cost":140,"duration":0,"level":2,"effect":{"tolerance":5,"speed":-5}},{"id":"ambience-quiet","cat":"ambience","icon":"🤫","name":"Sessiz Alışveriş Saati","cost":15,"duration":180,"level":1,"when":"quiet","effect":{"tolerance":10,"tip":2}},{"id":"ambience-art","cat":"ambience","icon":"🎨","name":"Çocuk Çizimleri Sergisi","cost":30,"duration":300,"level":1,"effect":{"traffic":10,"demand":{"sut":1,"biskuvi":1},"tip":1}},{"id":"ambience-kids","cat":"ambience","icon":"🧸","name":"Çocuk Oyun Köşesi","cost":220,"duration":0,"level":3,"effect":{"basket":0.45,"traffic":8}},{"id":"service-greeting","cat":"service","icon":"👋","name":"Kapıda Karşılama","cost":15,"duration":180,"level":1,"effect":{"traffic":10,"accept":10}},{"id":"service-taste","cat":"service","icon":"🍓","name":"Meyve Tadım Tabağı","cost":40,"duration":180,"level":1,"effect":{"demand":{"manav":2},"extra":{"manav":0.7}}},{"id":"service-nut-taste","cat":"service","icon":"🥜","name":"Kuruyemiş İkramı","cost":55,"duration":180,"level":2,"effect":{"demand":{"kuruyemis":2.5},"extra":{"kuruyemis":0.6}}},{"id":"service-bags","cat":"service","icon":"🛍️","name":"Ücretsiz Alışveriş Çantası","cost":10,"duration":240,"level":1,"effect":{"basket":0.45,"perCustomer":1.5}},{"id":"service-helper","cat":"service","icon":"🧑‍💼","name":"Raf Danışmanı","cost":75,"duration":240,"level":2,"effect":{"substitute":70,"speed":10,"perCustomer":1,"basket":0.25}},{"id":"service-packing","cat":"service","icon":"📦","name":"Kasada Poşetleme Yardımı","cost":45,"duration":240,"level":1,"effect":{"qty":0.25,"tip":2,"perCustomer":1}},{"id":"service-queuewater","cat":"service","icon":"🥤","name":"Sırada Bekleyene Su İkramı","cost":25,"duration":180,"level":1,"when":"busy","effect":{"accept":30,"tip":2,"tolerance":4}},{"id":"service-list","cat":"service","icon":"📝","name":"Alışveriş Listesi Hazırlama","cost":30,"duration":240,"level":1,"effect":{"basket":0.5,"browse":15,"traffic":-3}},{"id":"service-prepack","cat":"service","icon":"🥪","name":"Hazır Beslenme Sepetleri","cost":65,"duration":240,"level":2,"when":"noon","effect":{"demand":{"sut":1,"ekmek":1,"manav":1},"qty":0.2,"traffic":10}},{"id":"service-express","cat":"service","icon":"⚡","name":"Hızlı Kasa Yardımcısı","cost":80,"duration":180,"level":2,"effect":{"scan":3,"traffic":8,"perCustomer":1}},{"id":"service-change","cat":"service","icon":"👏","name":"Her Alışverişte Teşekkür Kartı","cost":15,"duration":300,"level":1,"effect":{"tipPct":3,"traffic":3}},{"id":"service-family","cat":"service","icon":"👨‍👩‍👧","name":"Ailelere Çift Kollu Sepet","cost":35,"duration":240,"level":1,"when":"weekend","effect":{"basket":1,"traffic":5}},{"id":"loyalty-points","cat":"loyalty","icon":"💳","name":"Puan Kartı","cost":40,"duration":300,"level":1,"effect":{"traffic":15,"checkout":{"type":"flat","value":3}}},{"id":"loyalty-stamp","cat":"loyalty","icon":"🔖","name":"Beşte Bir Ödüllü Damga Kartı","cost":45,"duration":360,"level":1,"effect":{"traffic":35,"checkout":{"type":"every","min":5,"value":35}}},{"id":"loyalty-member","cat":"loyalty","icon":"⭐","name":"Kulüp Üyelerine Ayrıcalık","cost":85,"duration":300,"level":2,"effect":{"basket":0.4,"tolerance":5,"checkout":{"type":"flat","value":4}}},{"id":"loyalty-milk-card","cat":"loyalty","icon":"🥛","name":"Süt Abonelik Kartı","cost":35,"duration":300,"level":1,"effect":{"demand":{"sut":2.5},"discount":{"sut":5},"extra":{"sut":0.5}}},{"id":"loyalty-student","cat":"loyalty","icon":"🎒","name":"Öğrenci Kartı İndirimi","cost":25,"duration":240,"level":1,"when":"afternoon","effect":{"traffic":30,"checkout":{"type":"flat","value":5}}},{"id":"loyalty-senior","cat":"loyalty","icon":"🧓","name":"Büyüklere Özel Erken Saat","cost":25,"duration":240,"level":1,"when":"morning","effect":{"traffic":20,"accept":20,"checkout":{"type":"small","min":100,"value":8},"speed":-5}},{"id":"loyalty-birthday","cat":"loyalty","icon":"🎂","name":"Doğum Günü Kulübü","cost":50,"duration":240,"level":2,"effect":{"demand":{"biskuvi":2},"basket":0.3,"tip":3}},{"id":"loyalty-neighbor-card","cat":"loyalty","icon":"🏘️","name":"Komşu Sadakat Kartı","cost":60,"duration":360,"level":2,"when":"weekday","effect":{"traffic":20,"basket":0.2,"tolerance":3}},{"id":"loyalty-points-double","cat":"loyalty","icon":"💎","name":"Çift Puan Günü","cost":70,"duration":180,"level":3,"effect":{"traffic":40,"basket":0.4,"checkout":{"type":"flat","value":8}}},{"id":"loyalty-wallet","cat":"loyalty","icon":"👛","name":"Aylık Alışveriş Defteri","cost":55,"duration":300,"level":2,"effect":{"demand":{"makarna":1,"sut":1,"su5l":1},"qty":0.35}},{"id":"loyalty-thank-gift","cat":"loyalty","icon":"🎁","name":"Sadık Müşteriye Küçük Hediye","cost":20,"duration":300,"level":1,"when":"even","effect":{"traffic":18,"perCustomer":3}},{"id":"loyalty-vip","cat":"loyalty","icon":"👑","name":"Altın Müşteri Kulübü","cost":150,"duration":360,"level":4,"effect":{"basket":0.8,"tolerance":10,"traffic":5,"perCustomer":2}},{"id":"community-school","cat":"community","icon":"🏫","name":"Okul Pikniğine Destek","cost":60,"duration":240,"level":1,"effect":{"traffic":18,"demand":{"su5l":1.5,"biskuvi":1.5},"xp":3}},{"id":"community-sports","cat":"community","icon":"⚽","name":"Mahalle Futbol Takımına Sponsor","cost":130,"duration":360,"level":2,"when":"weekend","effect":{"traffic":45,"demand":{"icecek":2,"su5l":1}}},{"id":"community-animals","cat":"community","icon":"🐱","name":"Sokak Canları İçin Mama Köşesi","cost":40,"duration":300,"level":1,"effect":{"traffic":12,"tip":1.5}},{"id":"community-books","cat":"community","icon":"📚","name":"Kitap Takas Dolabı","cost":110,"duration":0,"level":2,"effect":{"traffic":6,"basket":0.15}},{"id":"community-recycle","cat":"community","icon":"♻️","name":"Geri Dönüşüm Toplama Kutusu","cost":75,"duration":0,"level":2,"effect":{"traffic":8,"checkout":{"type":"flat","value":1}}},{"id":"community-producer","cat":"community","icon":"🧑‍🌾","name":"Yerel Üretici Buluşması","cost":65,"duration":240,"level":2,"when":"morning","effect":{"demand":{"manav":2,"kuruyemis":1.5},"extra":{"manav":0.4},"tolerance":4}},{"id":"community-muhtar","cat":"community","icon":"🏛️","name":"Muhtarlık Duyuru Panosu","cost":20,"duration":300,"level":1,"effect":{"traffic":12,"demand":{"su5l":1}}},{"id":"community-workshop","cat":"community","icon":"✂️","name":"Çocuklar İçin El İşi Atölyesi","cost":90,"duration":180,"level":3,"when":"weekend","effect":{"traffic":35,"basket":0.6,"speed":-10}},{"id":"community-park","cat":"community","icon":"🌳","name":"Park Temizliği Etkinliği","cost":50,"duration":240,"level":1,"effect":{"traffic":15,"tolerance":6}},{"id":"community-shared","cat":"community","icon":"🤝","name":"Askıda Ekmek Desteği","cost":45,"duration":240,"level":1,"effect":{"traffic":20,"demand":{"ekmek":1.5},"perCustomer":1}},{"id":"community-neighbor-shop","cat":"community","icon":"🥖","name":"Komşu Esnaflarla Ortak Tanıtım","cost":55,"duration":240,"level":2,"effect":{"traffic":25,"demand":{"ekmek":1,"sut":1}}},{"id":"community-photo","cat":"community","icon":"📷","name":"Mahalle Hatıra Fotoğraf Köşesi","cost":35,"duration":180,"level":1,"when":"even","effect":{"traffic":20,"basket":0.3}},{"id":"season-spring","cat":"season","icon":"🌸","name":"Bahar Yeşillikleri Şenliği","cost":60,"duration":240,"level":1,"effect":{"demand":{"manav":2.5},"traffic":12,"extra":{"manav":0.3}}},{"id":"season-summer","cat":"season","icon":"🌞","name":"Yaz Serinlik Festivali","cost":70,"duration":240,"level":2,"effect":{"demand":{"icecek":2.5,"su5l":2},"extra":{"icecek":0.6},"traffic":10}},{"id":"season-autumn","cat":"season","icon":"🍂","name":"Sonbahar Kuruyemiş Günleri","cost":65,"duration":240,"level":2,"effect":{"demand":{"kuruyemis":3},"extra":{"kuruyemis":0.5},"discount":{"kuruyemis":-3}}},{"id":"season-winter","cat":"season","icon":"🍲","name":"Kışlık Kiler Hazırlığı","cost":75,"duration":240,"level":2,"effect":{"demand":{"makarna":2,"su5l":1.5},"qty":0.4}},{"id":"season-children","cat":"season","icon":"🎈","name":"23 Nisan Çocuk Şenliği","cost":100,"duration":240,"level":2,"effect":{"traffic":40,"demand":{"biskuvi":2},"perCustomer":2}},{"id":"season-republic","cat":"season","icon":"🇹🇷","name":"Cumhuriyet Bayramı Süsleri","cost":70,"duration":240,"level":2,"effect":{"traffic":30,"basket":0.3,"tip":1}},{"id":"season-newyear","cat":"season","icon":"🎆","name":"Yılbaşı İkram Masası","cost":110,"duration":240,"level":3,"effect":{"demand":{"kuruyemis":2,"biskuvi":1.5},"basket":0.7,"traffic":10}},{"id":"season-ramadan","cat":"season","icon":"🌙","name":"Ramazan İftar Hazırlığı","cost":80,"duration":240,"level":2,"when":"evening","effect":{"traffic":55,"demand":{"ekmek":2,"manav":1},"qty":0.3}},{"id":"season-eid","cat":"season","icon":"🍬","name":"Bayram Kolonyası ve Şeker İkramı","cost":60,"duration":240,"level":1,"when":"morning","effect":{"traffic":35,"tip":3}},{"id":"season-teachers","cat":"season","icon":"🍎","name":"Öğretmenler Günü Hediyesi","cost":45,"duration":240,"level":1,"when":"weekday","effect":{"demand":{"kuruyemis":1.5,"manav":1},"tolerance":7}},{"id":"season-mothers","cat":"season","icon":"💐","name":"Anneler Günü Sürprizi","cost":70,"duration":240,"level":2,"when":"weekend","effect":{"basket":1,"traffic":15,"perCustomer":2}},{"id":"season-school-start","cat":"season","icon":"✏️","name":"Okula Dönüş Haftası","cost":85,"duration":300,"level":3,"effect":{"demand":{"sut":2,"biskuvi":1.5,"ekmek":1},"extra":{"sut":0.5},"traffic":15}},{"id":"upgrade-scanner","cat":"upgrade","icon":"🔎","name":"Çoklu Barkod Okuyucu","cost":250,"duration":0,"level":2,"effect":{"scan":2}},{"id":"upgrade-self","cat":"upgrade","icon":"🤖","name":"Temassız Ödeme Terminali","cost":200,"duration":0,"level":2,"effect":{"tip":1,"scan":1,"speed":5}},{"id":"upgrade-shelves","cat":"upgrade","icon":"🗄️","name":"Genişletilmiş Raf Sistemi","cost":300,"duration":0,"level":2,"effect":{"capacity":8}},{"id":"upgrade-cold","cat":"upgrade","icon":"🧊","name":"Ek Soğutmalı Dolap","cost":350,"duration":0,"level":3,"effect":{"capacity":5,"demand":{"sut":1,"icecek":1},"extra":{"sut":0.15}}},{"id":"upgrade-carts","cat":"upgrade","icon":"🛒","name":"Büyük Alışveriş Arabaları","cost":220,"duration":0,"level":2,"effect":{"basket":0.35}},{"id":"upgrade-aisles","cat":"upgrade","icon":"➡️","name":"Tek Yönlü Akıcı Koridorlar","cost":280,"duration":0,"level":3,"effect":{"speed":15,"browse":10}},{"id":"upgrade-bakery-oven","cat":"upgrade","icon":"🔥","name":"Markete Ekmek Fırını","cost":400,"duration":0,"level":3,"effect":{"demand":{"ekmek":2},"extra":{"ekmek":0.4},"traffic":8}},{"id":"upgrade-screen","cat":"upgrade","icon":"🖥️","name":"Dijital Tanıtım Ekranı","cost":450,"duration":0,"level":4,"effect":{"traffic":15,"demand":{"kuruyemis":0.8,"biskuvi":0.8}}},{"id":"upgrade-solar","cat":"upgrade","icon":"☀️","name":"Güneş Enerjili Aydınlatma","cost":500,"duration":0,"level":4,"effect":{"traffic":10,"tipPct":2,"tolerance":3}},{"id":"upgrade-second-entrance","cat":"upgrade","icon":"🚪","name":"Geniş Otomatik Giriş","cost":550,"duration":0,"level":4,"effect":{"traffic":20,"speed":10}},{"id":"upgrade-mist","cat":"upgrade","icon":"💦","name":"Manav Nemlendirme Sistemi","cost":320,"duration":0,"level":3,"effect":{"demand":{"manav":1.5},"discount":{"manav":-5}}},{"id":"upgrade-analytics","cat":"upgrade","icon":"📈","name":"Akıllı Stok Öneri Sistemi","cost":600,"duration":0,"level":5,"effect":{"substitute":50,"basket":0.25,"xp":2}},{"id":"supply-cooperative","cat":"supply","icon":"🤝","name":"Esnaf Alım Kooperatifi","cost":50,"duration":300,"level":1,"effect":{"wholesale":8}},{"id":"supply-bigorder","cat":"supply","icon":"🚚","name":"Toptancı Teslimat Anlaşması","cost":20,"duration":300,"level":1,"effect":{"shipping":100}},{"id":"supply-partial-ship","cat":"supply","icon":"🚲","name":"Bisikletli Kurye Teslimatı","cost":10,"duration":180,"level":1,"effect":{"shipping":60,"wholesale":2}},{"id":"supply-milk-supplier","cat":"supply","icon":"🥛","name":"Süt Çiftliğiyle Doğrudan Anlaşma","cost":40,"duration":240,"level":1,"effect":{"wholesale":5,"demand":{"sut":1.5},"discount":{"sut":3}}},{"id":"supply-bulk","cat":"supply","icon":"📦","name":"Toplu Alım Danışmanı","cost":80,"duration":360,"level":3,"effect":{"wholesale":12,"traffic":-3}},{"id":"supply-substitute","cat":"supply","icon":"🔄","name":"Benzer Ürün Önerisi","cost":15,"duration":240,"level":1,"effect":{"substitute":100}},{"id":"supply-night-stock","cat":"supply","icon":"🌜","name":"Akşam Stok Sayımı Eğitimi","cost":30,"duration":240,"level":1,"when":"evening","effect":{"xp":5,"capacity":3}},{"id":"supply-small-credit","cat":"supply","icon":"🧺","name":"Küçük Kasa Düzeni","cost":20,"duration":180,"level":1,"when":"even","effect":{"scan":2,"perCustomer":0.5}},{"id":"supply-training","cat":"supply","icon":"🎓","name":"Çalışanlara Satış Eğitimi","cost":100,"duration":360,"level":2,"effect":{"xp":6,"accept":10,"tolerance":3}},{"id":"supply-price-match","cat":"supply","icon":"⚖️","name":"Fiyat Eşitleme Güvencesi","cost":35,"duration":240,"level":2,"effect":{"accept":30,"traffic":10,"allDiscount":3}},{"id":"supply-staff-bonus","cat":"supply","icon":"🏅","name":"Günlük Ekip Ödülü","cost":120,"duration":300,"level":3,"effect":{"traffic":12,"speed":15,"scan":1,"tip":1}},{"id":"supply-round","cat":"supply","icon":"💚","name":"Hesabı Aşağı Yuvarlama","cost":10,"duration":240,"level":1,"effect":{"checkout":{"type":"flat","value":2},"traffic":8,"accept":5}}];

const BY_ID = new Map(SALES_METHODS.map(m=>[m.id,m]));
export const salesMethod = (id:string) => BY_ID.get(id);
export const MAX_ACTIVE_METHODS=6;
export const MAX_SALES_CUSTOMERS=8;
const NAMES:Record<string,string>={ekmek:'Ekmek',sut:'Süt',makarna:'Makarna',biskuvi:'Bisküvi',icecek:'Soğuk İçecek',su5l:'5L Su',manav:'Manav',kuruyemis:'Kuruyemiş'};
const pname=(id:string)=>NAMES[id]??id;
const n=(v:number)=>+v.toFixed(2);
const signed=(v:number)=>(v>0?'+':'−')+String(n(Math.abs(v))).replace('.',',');

export const WHEN_TEXT:Record<When,string>={
 morning:'08:00–11:00',noon:'11:00–14:00',afternoon:'14:00–17:00',evening:'17:00–21:00',
 even:'Her 2 müşteriden biri',odd:'Her 3 müşteriden biri',quiet:'Markette en fazla 1 müşteri varken',
 busy:'Kasada müşteri beklerken',full:'En az 6 çeşit ürün varken',low:'Stoku 1–2 olan bir ürün varken',
 weekend:'Hafta sonu (her 6. ve 7. gün)',weekday:'Hafta içi günleri',
};

export function conditionMet(w:When|undefined,c:SalesContext):boolean {
 switch(w){
  case undefined:return true;
  case 'morning':return c.clockMin>=480&&c.clockMin<660;
  case 'noon':return c.clockMin>=660&&c.clockMin<840;
  case 'afternoon':return c.clockMin>=840&&c.clockMin<1020;
  case 'evening':return c.clockMin>=1020&&c.clockMin<1260;
  case 'even':return c.id%2===0;
  case 'odd':return c.id%3===0;
  case 'quiet':return c.customers<=1;
  case 'busy':return c.queue>=1;
  case 'full':return Object.values(c.stock).filter(v=>v>0).length>=6;
  case 'low':return Object.values(c.stock).some(v=>v>0&&v<=2);
  case 'weekend':return c.day%7===6||c.day%7===0;
  case 'weekday':return c.day%7!==6&&c.day%7!==0;
 }
}

export const SYNERGIES=[
 {id:'ads-promo',a:'ads',b:'promo',name:'Reklam + Kampanya',effect:{traffic:8}},
 {id:'ambience-service',a:'ambience',b:'service',name:'Atmosfer + Hizmet',effect:{tolerance:3,tip:1}},
 {id:'display-loyalty',a:'display',b:'loyalty',name:'Sergileme + Sadakat',effect:{basket:.15}},
 {id:'community-season',a:'community',b:'season',name:'Mahalle + Özel Gün',effect:{traffic:8}},
 {id:'upgrade-supply',a:'upgrade',b:'supply',name:'Geliştirme + Tedarik',effect:{wholesale:2,speed:5}},
] as {id:string;a:string;b:string;name:string;effect:Effects}[];

export const CONFLICTS:string[][]=[
 ['ambience-calm','ambience-upbeat'],
 ['ambience-quiet','ambience-upbeat'],
 ['ambience-calm','ads-megaphone'],
 ['ambience-quiet','ads-megaphone'],
 ['promo-premium','supply-price-match'],
 ['supply-cooperative','supply-bulk'],
];
export function conflictWith(id:string,s:SalesSave):SalesMethod|undefined {
 for(const other of Object.keys(s.active)){
  if(other===id||s.active[other].paused)continue;
  if(CONFLICTS.some(p=>p[0]===id&&p.slice(1).includes(other)||p[0]===other&&p.slice(1).includes(id)))return BY_ID.get(other);
 }
 return undefined;
}

export function normalizeSales(raw:unknown):SalesSave {
 const out:SalesSave={active:{},served:0,spent:0};
 if(!raw||typeof raw!=='object')return out;
 const r=raw as Partial<SalesSave>;
 out.served=Number.isFinite(r.served)?Math.max(0,Math.floor(r.served!)):0;
 out.spent=Number.isFinite(r.spent)?Math.max(0,r.spent!):0;
 let count=0;
 if(r.active&&typeof r.active==='object')for(const [id,v] of Object.entries(r.active)){
  const m=BY_ID.get(id);if(!m||!v||typeof v!=='object')continue;
  const rem=m.duration===0?0:Number(v.remaining);
  if(m.duration>0&&(!Number.isFinite(rem)||rem<=0))continue;
  const p={remaining:Math.min(rem,m.duration),...(v.paused&&m.duration===0?{paused:true}:{})};
  if(!p.paused){if(count>=MAX_ACTIVE_METHODS){if(m.duration===0)p.paused=true;else continue;}else count++;}
  out.active[id]=p;
 }
 return out;
}
export function enabledMethods(s:SalesSave|undefined):SalesMethod[]{
 if(!s)return [];
 return Object.keys(s.active).filter(id=>!s.active[id].paused).map(id=>BY_ID.get(id)).filter((m):m is SalesMethod=>!!m);
}
export function purchaseError(s:SalesSave,id:string,level:number,balance:number):string|null {
 const m=BY_ID.get(id);if(!m)return 'Yöntem bulunamadı.';
 if(s.active[id])return 'Bu yöntem zaten alınmış.';
 if(level<m.level)return 'Mağaza seviyesi '+m.level+' gerekli.';
 if(enabledMethods(s).length>=MAX_ACTIVE_METHODS)return 'Aynı anda en fazla '+MAX_ACTIVE_METHODS+' yöntem çalışabilir.';
 const c=conflictWith(id,s);if(c)return c.name+' ile birlikte kullanılamaz.';
 if(balance<m.cost)return 'Yetersiz bakiye.';
 return null;
}

export interface SalesTotal {
 traffic:number;basket:number;qty:number;tolerance:number;accept:number;speed:number;browse:number;
 demand:Record<string,number>;extra:Record<string,number>;discount:Record<string,number>;allDiscount:number;
 scan:number;tip:number;tipPct:number;perCustomer:number;xp:number;checkout:CheckoutRule[];
 capacity:number;wholesale:number;shipping:number;substitute:number;synergies:string[];
}
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const LIMITS={
 traffic:[-20,150],basket:[-1,3],qty:[-.5,1.5],tolerance:[-5,25],accept:[0,35],speed:[-15,50],browse:[-20,60],
 allDiscount:[-6,25],scan:[0,5],tip:[0,12],tipPct:[-3,6],perCustomer:[0,100],xp:[0,10],
 capacity:[0,24],wholesale:[0,15],shipping:[0,100],substitute:[0,100],
} as const;

export function computeSales(s:SalesSave|undefined,c?:SalesContext):SalesTotal {
 const t:SalesTotal={traffic:0,basket:0,qty:0,tolerance:0,accept:0,speed:0,browse:0,demand:{},extra:{},discount:{},allDiscount:0,scan:0,tip:0,tipPct:0,perCustomer:0,xp:0,checkout:[],capacity:0,wholesale:0,shipping:0,substitute:0,synergies:[]};
 const active=enabledMethods(s).filter(m=>!c||conditionMet(m.when,c));
 const add=(e:Effects)=>{
  for(const k of Object.keys(LIMITS) as (keyof typeof LIMITS)[])t[k]+=e[k]??0;
  for(const key of ['demand','extra','discount'] as const)for(const [p,v] of Object.entries(e[key]??{}))t[key][p]=(t[key][p]??0)+v;
  if(e.checkout)t.checkout.push(e.checkout);
 };
 for(const m of active)add(m.effect);
 const cats=new Set(active.map(m=>m.cat));
 for(const sy of SYNERGIES)if(cats.has(sy.a)&&cats.has(sy.b)){add(sy.effect);t.synergies.push(sy.name);}
 for(const k of Object.keys(LIMITS) as (keyof typeof LIMITS)[])t[k]=n(clamp(t[k],LIMITS[k][0],LIMITS[k][1]));
 for(const p of Object.keys(t.demand))t.demand[p]=clamp(t.demand[p],0,6);
 for(const p of Object.keys(t.extra))t.extra[p]=clamp(t.extra[p],-1,2);
 for(const p of Object.keys(t.discount))t.discount[p]=clamp(t.discount[p],-8,30);
 return t;
}

/** Müşteri numarasına bağlı, tekrarlanabilir kesir dağılımı. */
export function salesRandom(id:number,salt=0):number {
 let h=Math.imul(id+1,374761393)^Math.imul(salt+1,668265263);
 h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;
 return (h>>>0)/4294967296;
}
const stochastic=(v:number,id:number,salt:number)=>{const f=Math.floor(v);return f+(salesRandom(id,salt)<v-f?1:0);};

export function chooseTargets(stocked:string[],id:number,extraCampaign:number,t:SalesTotal):string[] {
 const base=Math.min(stocked.length,1+id%3+extraCampaign);
 if(!Object.keys(t.demand).length&&t.basket===0){
  const out:string[]=[];
  for(let i=0;i<base;i++){const p=stocked[(id+i*3)%stocked.length];if(!out.includes(p))out.push(p);}
  return out;
 }
 const count=Math.min(stocked.length,Math.max(base,6),Math.max(1,base+stochastic(t.basket,id,1)));
 // Başlangıç sırasını koru, ürün ağırlıklarına göre kalanlardan seç.
 const pool=stocked.map((_,i)=>stocked[(id+i*3)%stocked.length]);
 if(new Set(pool).size<stocked.length){pool.length=0;pool.push(...stocked.slice(id%stocked.length),...stocked.slice(0,id%stocked.length));}
 const out:string[]=[];
 for(let i=0;i<count&&pool.length;i++){
  if(!Object.keys(t.demand).length){out.push(pool.shift()!);continue;}
  const weights=pool.map((p,j)=>(1+(t.demand[p]??0))*(1+(pool.length-j)/pool.length));
  let r=salesRandom(id,10+i)*weights.reduce((a,b)=>a+b,0),idx=pool.length-1;
  for(let j=0;j<weights.length;j++){r-=weights[j];if(r<0){idx=j;break;}}
  out.push(pool.splice(idx,1)[0]);
 }
 return out;
}
export function unitsFor(pid:string,id:number,discounted:boolean,t:SalesTotal):number {
 const base=1+id%2+(discounted?1:0);
 let salt=20;for(let i=0;i<pid.length;i++)salt+=pid.charCodeAt(i);
 const add=stochastic(t.qty+(t.extra[pid]??0),id,salt);
 return Math.max(1,Math.min(Math.max(base,4),base+add));
}
export function salesPrice(base:number,pid:string,t:SalesTotal,campaignDiscount=0):{price:number;discountPct:number} {
 const d=clamp(t.allDiscount+(t.discount[pid]??0),-8,25);
 if(d===0){
  if(campaignDiscount>0)return {price:Math.max(1,Math.round(base*(1-campaignDiscount/100)*2)/2),discountPct:campaignDiscount};
  return {price:base,discountPct:0};
 }
 let price=base*(1-d/100);
 if(campaignDiscount>0)price*=1-campaignDiscount/100;
 price=Math.max(1,Math.round(price*2)/2);
 return {price,discountPct:Math.round((1-price/base)*100)};
}
export function decision(price:number,market:number,discounted:boolean,t:SalesTotal,roll:number):'buy'|'skip'|'reject' {
 // Ek tolerans hem kesin alım hem de ret sınırını yükseltir.
 const tol=t.tolerance/100;
 if(price>market*(1.3+tol)+.0001)return 'reject';
 if(discounted||price<=market*(1.15+tol)+.0001||roll<.65+t.accept/100)return 'buy';
 return 'skip';
}

export interface SaleItem {productId:string;price:number;discountPct?:number}
/** Sepete kasada uygulanan indirimler; toplam indirim sepetin %50'sini geçmez. */
export function applyCheckoutRules<T extends SaleItem>(items:T[],t:SalesTotal,served:number):number {
 const total=items.reduce((a,b)=>a+b.price,0);
 if(total<=0||!t.checkout.length)return 0;
 const cuts=new Array<number>(items.length).fill(0);
 const spread=(amount:number,indices:number[])=>{
  const avail=indices.reduce((a,i)=>a+Math.max(0,items[i].price-cuts[i]),0);
  const use=Math.min(amount,avail);if(use<=0)return;
  for(const i of indices)cuts[i]+=use*Math.max(0,items[i].price-cuts[i])/avail;
 };
 const all=items.map((_,i)=>i);
 for(const r of t.checkout){
  switch(r.type){
   case 'two':{
    const group=r.value===100?2:3;
    for(const p of r.products??[]){
     const ids=all.filter(i=>items[i].productId===p).sort((a,b)=>items[b].price-items[a].price);
     if(group===2){for(let j=0;j+1<ids.length;j+=2)spread(items[ids[j+1]].price,[ids[j+1]]);}
     else{if(ids.length>=3)spread(items[ids[ids.length-1]].price*.5,[ids[ids.length-1]]);}
    }
    break;
   }
   case 'bundle':{
    const ps=r.products??[];
    if(ps.every(p=>items.some(i=>i.productId===p))){
      const ids=all.filter(i=>ps.includes(items[i].productId));
      spread(ids.reduce((a,i)=>a+items[i].price,0)*r.value/100,ids);
    }break;
   }
   case 'threshold':if(total>=(r.min??0))spread(r.value,all);break;
   case 'small':if(total<=(r.min??0))spread(total*r.value/100,all);break;
   case 'every':if((served+1)%(r.min??3)===0)spread(total*r.value/100,all);break;
   case 'flat':spread(r.value,all);break;
   case 'cheapest':{const i=all.reduce((a,b)=>items[b].price<items[a].price?b:a,0);spread(items[i].price*r.value/100,[i]);break;}
  }
 }
 let desired=Math.min(cuts.reduce((a,b)=>a+b,0),total*.5);
 if(desired<=0)return 0;
 const newTotal=Math.max(0,Math.round((total-desired)*2)/2);
 let left=0;
 // %50 sınırını aşmadan yarım liraya yuvarla.
 let allowed=total-newTotal;
 if(allowed>total*.5)allowed-=.5;
 left=Math.max(0,allowed);
 const applied=new Array<number>(items.length).fill(0);
 const sumCuts=cuts.reduce((a,b)=>a+b,0);
 for(let i=0;i<items.length;i++){
   applied[i]=Math.min(Math.floor(items[i].price*2)/2,Math.floor((left*cuts[i]/sumCuts)*2+1e-8)/2);
 }
 let rest=Math.round((left-applied.reduce((a,b)=>a+b,0))*100)/100;
 while(rest>=.5){
   let best=-1;
   for(let i=0;i<items.length;i++)if(items[i].price-applied[i]>=.5){
     if(best<0||(cuts[i]-applied[i])>(cuts[best]-applied[best]))best=i;
   }
   if(best<0)break;
   applied[best]+=.5;rest-=.5;
 }
 let sum=0;
 for(let i=0;i<items.length;i++){
   const cut=applied[i];
   if(cut>0){
     const orig=items[i].price;
     items[i].price=Math.round((orig-cut)*100)/100;sum+=cut;
     items[i].discountPct=Math.max(items[i].discountPct??0,Math.round(cut/orig*100));
   }
 }
 return Math.round(sum*100)/100;
}

export function describeEffects(e:Effects):string[] {
 const a:string[]=[];
 const add=(v:number|undefined,label:string,pct=true)=>{if(v)a.push(label+' '+(pct?(v>0?'+%':'−%')+String(n(Math.abs(v))).replace('.',','):signed(v)));};
 add(e.traffic,'Müşteri gelişi');
 if(e.basket)a.push('Sepet çeşidi '+signed(e.basket)+' ürün');
 if(e.qty)a.push('Her üründen '+signed(e.qty)+' adet');
 if(e.tolerance)a.push('Fiyat toleransı '+signed(e.tolerance)+' puan');
 if(e.accept)a.push('Pahalı ürünü alma şansı '+signed(e.accept)+' puan');
 add(e.speed,'Müşteri yürüyüşü');add(e.browse,'Raf seçme hızı');
 if(e.demand&&Object.keys(e.demand).length)a.push('Daha çok tercih edilir: '+Object.keys(e.demand).map(pname).join(', '));
 for(const [p,v] of Object.entries(e.extra??{}))a.push(pname(p)+' '+signed(v)+' adet');
 for(const [p,v] of Object.entries(e.discount??{}))a.push(pname(p)+(v>0?' %':' fiyatı +%')+n(Math.abs(v))+(v>0?' indirim':''));
 if(e.allDiscount)a.push('Tüm ürünler '+(e.allDiscount>0?'%'+e.allDiscount+' indirim':'%'+(-e.allDiscount)+' zamlı'));
 if(e.scan)a.push('Kasada '+e.scan+' ürün otomatik okunur');
 if(e.tip)a.push('Bahşiş '+signed(e.tip)+' ₺');
 if(e.tipPct)a.push('Bahşiş '+signed(e.tipPct)+'%');
 if(e.xp)a.push('Satış başına XP '+signed(e.xp));
 if(e.capacity)a.push('Her rafın kapasitesi +'+e.capacity);
 if(e.wholesale)a.push('Toptan alış %'+e.wholesale+' ucuz');
 if(e.shipping)a.push('Kargo %'+e.shipping+' ucuz');
 if(e.substitute)a.push('Ürün biterse %'+e.substitute+' şansla başka ürün alır');
 const r=e.checkout;
 if(r)switch(r.type){
  case 'two':a.push(r.value===100?'Her 2 ekmekte 1 ekmek ücretsiz':'3 ve üzeri bisküvide en ucuz bisküvi yarı fiyat');break;
  case 'bundle':a.push((r.products??[]).map(pname).join(' + ')+' birlikteyse bunlara %'+r.value+' indirim');break;
  case 'threshold':a.push(r.min+' ₺ ve üzeri sepette '+r.value+' ₺ indirim');break;
  case 'small':a.push(r.min+' ₺ veya altındaki sepette %'+r.value+' indirim');break;
  case 'every':a.push('Her '+r.min+'. ödemede hesapta %'+r.value+' indirim');break;
  case 'flat':a.push('Her hesapta '+r.value+' ₺ indirim');break;
  case 'cheapest':a.push('Sepetin en ucuz ürünü yarı fiyat');break;
 }
 if(e.perCustomer)a.push('Her ödemede '+e.perCustomer+' ₺ ek gider');
 return a;
}
export function durationText(m:SalesMethod){return m.duration===0?'Kalıcı':(m.duration/60)+' dk (market açıkken)';}
export function whenText(m:SalesMethod){return m.when?WHEN_TEXT[m.when]:'Her zaman';}

export function tickSales(s:SalesSave|undefined,dt:number):SalesMethod[] {
 const ended:SalesMethod[]=[];if(!s)return ended;
 if(!(dt>0))return ended;
 for(const [id,v] of Object.entries(s.active)){
  const m=BY_ID.get(id);if(!m){delete s.active[id];continue;}
  if(m.duration>0){v.remaining-=dt;if(v.remaining<=0){delete s.active[id];ended.push(m);}}
 }
 return ended;
}

export const EMPTY_SALES = computeSales(undefined);
export function remainingText(m:SalesMethod,v:{remaining:number;paused?:boolean}):string {
 if(m.duration===0)return v.paused?'Duraklatıldı':'Kalıcı';
 const sec=Math.max(0,Math.ceil(v.remaining));
 return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')+' kaldı';
}
