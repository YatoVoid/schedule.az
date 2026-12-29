import type { Locale } from "./i18n/core";

// Legal text per language. English is the governing version; a material
// change to the terms also needs a TERMS_VERSION bump in terms.ts.
export type LegalDoc = { title: string; sections: [string, string[]][] };

export const PRIVACY = {
  en: {
  "title": "Privacy Policy",
  "sections": [
    [
      "What we collect",
      [
        "To create an account we collect a phone number or email address, and whichever name and username you set afterward. If you upload a profile photo, business logo, or business photos, we store those image files. If a business sets an address or map location for itself, that location is public on its store page.",
        "When you book an appointment, we store the store, service, staff member, and time you booked, plus any note you add. If you leave a rating, we store the rating and any comment you write."
      ]
    ],
    [
      "How we use it",
      [
        "Your phone number or email is used to send a one-time login code and, where a business has SMS/email reminders enabled, booking confirmations and reminders. If you completed a visit, we may later send one reminder to come back; every such message has a link to stop them. We do not sell your data or share it with advertisers. We do not run third-party analytics or advertising trackers on this site.",
        "A business you book with can see your name, phone or email, and booking history with that business. A business cannot see your bookings or reviews at other businesses."
      ]
    ],
    [
      "Where it's stored",
      [
        "Account, booking, and review data is stored in a database we operate. Uploaded images (avatars, logos, business photos) are stored on our server's disk. Login codes are sent through Resend (email) or a self-hosted SMS gateway (phone) and are deleted within a day or so of expiring.",
        "To stop abuse we record the recipient and IP address of each message we send for 30 days, and security events such as failed sign-ins for 180 days.",
        "Store pages show a Google map and the directory map uses OpenStreetMap, so your browser contacts those services when a map is displayed."
      ]
    ],
    [
      "Your choices",
      [
        "You can edit your name, username, and avatar from your account page at any time. You can remove a favorite or cancel an upcoming booking yourself. You can delete your account from the Profile tab of your account page. For a copy of your data, or if you need help, email us at privacy@schedule.az and we'll act on it within a reasonable time."
      ]
    ],
    [
      "Changes",
      [
        "If we materially change what we collect or how we use it, we'll update this page and change the date above."
      ]
    ]
  ]
},
  az: {
  "title": "Məxfilik siyasəti",
  "sections": [
    [
      "Hansı məlumatları toplayırıq",
      [
        "Hesab yaratmaq üçün telefon nömrəsi və ya e-poçt ünvanı, həmçinin sonradan daxil etdiyiniz ad və istifadəçi adını toplayırıq. Profil şəkli, biznes loqosu və ya biznes fotoları yükləsəniz, həmin şəkil fayllarını saxlayırıq. Biznes öz ünvanını və ya xəritədə yerini göstərərsə, bu məlumat onun səhifəsində hamıya açıq olur.",
        "Rezervasiya etdikdə biznesi, xidməti, mütəxəssisi və seçdiyiniz vaxtı, habelə əlavə etdiyiniz qeydi saxlayırıq. Qiymətləndirmə qoysanız, onu və yazdığınız rəyi saxlayırıq."
      ]
    ],
    [
      "Onlardan necə istifadə edirik",
      [
        "Telefon nömrəniz və ya e-poçtunuz birdəfəlik giriş kodu, rezervasiya təsdiqləri və xatırlatmalar göndərmək üçün istifadə olunur. Tamamlanmış ziyarətdən sonra sizə yenidən gəlmək barədə bir xatırlatma göndərə bilərik; hər belə mesajda onları dayandırmaq üçün keçid var. Məlumatlarınızı satmırıq və reklamçılarla bölüşmürük. Bu saytda üçüncü tərəfin analitika və ya reklam izləyicilərini işlətmirik.",
        "Rezervasiya etdiyiniz biznes adınızı, telefon və ya e-poçtunuzu və həmin biznesdəki rezervasiya tarixçənizi görə bilər. Biznes digər bizneslərdəki rezervasiya və rəylərinizi görə bilməz."
      ]
    ],
    [
      "Məlumatlar harada saxlanılır",
      [
        "Hesab, rezervasiya və rəy məlumatları bizim idarə etdiyimiz verilənlər bazasında saxlanılır. Yüklənmiş şəkillər (profil şəkilləri, loqolar, biznes fotoları) serverimizin diskində saxlanılır. Giriş kodları Resend (e-poçt) və ya öz SMS şlüzümüz (telefon) vasitəsilə göndərilir və daxil etdiyiniz kodu yoxlamaq üçün lazım olandan artıq saxlanılmır: müddəti bitdikdən təxminən bir gün ərzində silinir.",
        "Sui-istifadənin qarşısını almaq üçün göndərilən hər mesajın ünvanını və IP ünvanını 30 gün, uğursuz giriş cəhdləri kimi təhlükəsizlik hadisələrini isə 180 gün saxlayırıq.",
        "Biznes səhifələrində Google xəritəsi, kataloq xəritəsində isə OpenStreetMap istifadə olunur, ona görə xəritə göstəriləndə brauzeriniz həmin xidmətlərə qoşulur."
      ]
    ],
    [
      "Sizin seçimləriniz",
      [
        "Adınızı, istifadəçi adınızı və profil şəklinizi istənilən vaxt hesab səhifənizdən dəyişə bilərsiniz. Seçilmişlərdən biznesi silə və ya gözləyən rezervasiyanı özünüz ləğv edə bilərsiniz. Hesabınızı hesab səhifəsinin Profil bölməsindən silə bilərsiniz. Məlumatlarınızın surəti və ya kömək üçün privacy@schedule.az ünvanına yazın, ağlabatan müddətdə icra edəcəyik."
      ]
    ],
    [
      "Dəyişikliklər",
      [
        "Topladığımız məlumatlarda və ya onlardan istifadədə əhəmiyyətli dəyişiklik etsək, bu səhifəni yeniləyəcək və yuxarıdakı tarixi dəyişəcəyik."
      ]
    ]
  ]
},
  ru: {
  "title": "Политика конфиденциальности",
  "sections": [
    [
      "Что мы собираем",
      [
        "Для создания аккаунта мы собираем номер телефона или адрес электронной почты, а также имя и имя пользователя, которые вы укажете позже. Если вы загружаете фото профиля, логотип или фотографии бизнеса, мы храним эти файлы. Если бизнес указывает адрес или точку на карте, эти данные видны всем на его странице.",
        "Когда вы записываетесь, мы сохраняем компанию, услугу, специалиста и выбранное время, а также вашу заметку. Если вы ставите оценку, мы сохраняем её и ваш комментарий."
      ]
    ],
    [
      "Как мы это используем",
      [
        "Номер телефона или почта нужны, чтобы отправлять одноразовый код входа, подтверждения записи и напоминания. После завершённого визита мы можем один раз напомнить о повторной записи; в каждом таком письме есть ссылка для отказа. Мы не продаём ваши данные и не передаём их рекламодателям. На сайте нет сторонней аналитики и рекламных трекеров.",
        "Компания, в которую вы записываетесь, видит ваше имя, телефон или почту и историю записей именно в этой компании. Ваши записи и отзывы в других компаниях ей не видны."
      ]
    ],
    [
      "Где хранятся данные",
      [
        "Данные аккаунтов, записей и отзывов хранятся в базе данных, которой управляем мы. Загруженные изображения (аватары, логотипы, фото бизнеса) хранятся на диске нашего сервера. Коды входа отправляются через Resend (почта) или собственный SMS-шлюз (телефон) и не хранятся дольше, чем нужно для проверки введённого кода: они удаляются примерно через день после истечения срока.",
        "Чтобы пресекать злоупотребления, мы 30 дней храним получателя и IP-адрес каждого отправленного сообщения, а события безопасности, например неудачные входы, 180 дней.",
        "На страницах компаний показывается карта Google, а на карте каталога — OpenStreetMap, поэтому при показе карты ваш браузер обращается к этим сервисам."
      ]
    ],
    [
      "Ваши возможности",
      [
        "Имя, имя пользователя и аватар можно в любой момент изменить на странице аккаунта. Вы можете сами убрать компанию из избранного или отменить предстоящую запись. Аккаунт можно удалить на вкладке «Профиль» своей страницы. Чтобы получить копию данных или помощь, напишите на privacy@schedule.az, и мы выполним запрос в разумный срок."
      ]
    ],
    [
      "Изменения",
      [
        "Если мы существенно изменим состав данных или способ их использования, мы обновим эту страницу и дату выше."
      ]
    ]
  ]
},
} as unknown as Record<Locale, LegalDoc>;

export const TERMS = {
  en: {
  "title": "Terms of Service",
  "sections": [
    [
      "What Schedule.az is",
      [
        "Schedule.az is a directory and booking tool for service businesses in Baku. We connect customers with businesses and pass along the booking details each side needs. We are not a party to the service a business provides you, and we don't set or collect payment for it, prices and payment are handled directly between you and the business."
      ]
    ],
    [
      "Accounts",
      [
        "You log in with a phone number or email using a one-time code. You're responsible for keeping access to that phone number or inbox secure, since it's how anyone can sign in to your account. Give us accurate contact information, since it's how a business reaches you about a booking."
      ]
    ],
    [
      "Bookings and reviews",
      [
        "A booking you make is a request to the business; the business can accept or decline it, and can cancel a confirmed booking if it can't take you. Showing up, cancelling, and paying for the service you booked are between you and the business.",
        "To keep the service usable for businesses, an account can have a limited number of bookings waiting for confirmation at once, and verification codes are limited per number, email address and network.",
        "You can only leave a rating for a business after a booking there is marked completed. Reviews must reflect an actual experience with that business. We may remove a review that's fake, abusive, or violates someone's rights."
      ]
    ],
    [
      "Reporting content",
      [
        "If you believe a review, business listing, or photo on Schedule.az infringes your rights or violates these terms, email legal@schedule.az with a description of the content, its location on the site, and why it should be removed. We review reports and remove content that violates these terms or applicable law."
      ]
    ],
    [
      "Content ownership",
      [
        "You keep ownership of photos and text you upload, and you grant us permission to display them on Schedule.az for the purpose of running the directory and booking flow. Don't upload anything you don't have the right to post.",
        "Photos are checked automatically when you upload them, and explicit images are refused. We may also remove any photo that isn't suitable for a public business directory."
      ]
    ],
    [
      "Liability",
      [
        "Schedule.az is provided as-is. We work to keep bookings accurate and the site available, but we don't guarantee a business will honor a booking, and we're not liable for a business's service, pricing, or conduct. To the extent allowed by law, our liability to you for any claim related to the service is limited to the amount, if any, you've paid us directly in the past twelve months."
      ]
    ],
    [
      "Changes to these terms",
      [
        "We may update these terms as the product changes. If a change is material, we'll update the date above and ask you to agree to the new version the next time you sign in or book."
      ]
    ],
    [
      "Contact",
      [
        "Questions about these terms: legal@schedule.az."
      ]
    ]
  ]
},
  az: {
  "title": "İstifadə şərtləri",
  "sections": [
    [
      "Schedule.az nədir",
      [
        "Schedule.az Bakıdakı xidmət biznesləri üçün kataloq və rezervasiya alətidir. Biz müştəriləri bizneslərlə əlaqələndirir və hər tərəfə lazım olan rezervasiya məlumatını ötürürük. Biznesin sizə göstərdiyi xidmətin tərəfi deyilik və onun ödənişini təyin etmir və yığmırıq: qiymət və ödəniş birbaşa sizinlə biznes arasındadır."
      ]
    ],
    [
      "Hesablar",
      [
        "Telefon nömrəsi və ya e-poçt ilə birdəfəlik kod vasitəsilə daxil olursunuz. Həmin nömrəyə və ya poçt qutusuna girişi qorumaq sizin məsuliyyətinizdir, çünki hesabınıza onun vasitəsilə daxil olmaq olar. Dəqiq əlaqə məlumatı verin, biznes rezervasiya barədə sizinlə onun vasitəsilə əlaqə saxlayır."
      ]
    ],
    [
      "Rezervasiyalar və rəylər",
      [
        "Etdiyiniz rezervasiya biznesə göndərilən sorğudur; biznes onu qəbul və ya rədd edə bilər, sizi qəbul edə bilməsə, təsdiqlənmiş rezervasiyanı ləğv edə bilər. Gəlmək, ləğv etmək və xidmətin ödənişi sizinlə biznes arasındadır.",
        "Xidmətin bizneslər üçün yararlı qalması məqsədilə bir hesabın eyni anda təsdiq gözləyən rezervasiyalarının sayı, habelə hər nömrə, e-poçt və şəbəkə üzrə təsdiq kodlarının sayı məhduddur.",
        "Biznesə yalnız oradakı rezervasiya tamamlanmış kimi qeyd edildikdən sonra qiymət verə bilərsiniz. Rəylər həmin bizneslə real təcrübəni əks etdirməlidir. Saxta, təhqiramiz və ya kiminsə hüquqlarını pozan rəyi silə bilərik."
      ]
    ],
    [
      "Məzmun barədə şikayət",
      [
        "Schedule.az-dakı rəy, biznes səhifəsi və ya fotonun hüquqlarınızı və ya bu şərtləri pozduğunu düşünürsünüzsə, məzmunun təsviri, saytdakı yeri və silinmə səbəbi ilə legal@schedule.az ünvanına yazın. Şikayətləri nəzərdən keçirir və şərtləri və ya qanunu pozan məzmunu silirik."
      ]
    ],
    [
      "Məzmun üzərində hüquqlar",
      [
        "Yüklədiyiniz foto və mətnlər sizin mülkiyyətinizdə qalır və siz kataloqun və rezervasiyanın işləməsi üçün onları Schedule.az-da göstərməyimizə icazə verirsiniz. Yerləşdirməyə haqqınız olmayan heç nə yükləməyin.",
        "Fotolar yüklənərkən avtomatik yoxlanılır və açıq-saçıq şəkillər qəbul edilmir. Açıq biznes kataloquna uyğun olmayan istənilən fotonu da silə bilərik."
      ]
    ],
    [
      "Məsuliyyət",
      [
        "Schedule.az olduğu kimi təqdim edilir. Rezervasiyaların dəqiq, saytın əlçatan olması üçün çalışırıq, lakin biznesin rezervasiyaya əməl edəcəyinə zəmanət vermirik və biznesin xidməti, qiyməti və davranışına görə məsuliyyət daşımırıq. Qanunun icazə verdiyi həddə, xidmətlə bağlı istənilən iddia üzrə qarşınızdakı məsuliyyətimiz son on iki ayda bizə birbaşa ödədiyiniz məbləğlə (əgər varsa) məhdudlaşır."
      ]
    ],
    [
      "Şərtlərin dəyişdirilməsi",
      [
        "Məhsul dəyişdikcə bu şərtləri yeniləyə bilərik. Dəyişiklik əhəmiyyətlidirsə, yuxarıdakı tarixi yeniləyəcək və növbəti giriş və ya rezervasiya zamanı yeni versiya ilə razılaşmağınızı xahiş edəcəyik."
      ]
    ],
    [
      "Əlaqə",
      [
        "Şərtlərlə bağlı suallar: legal@schedule.az."
      ]
    ]
  ]
},
  ru: {
  "title": "Условия использования",
  "sections": [
    [
      "Что такое Schedule.az",
      [
        "Schedule.az — каталог и сервис записи для компаний сферы услуг в Баку. Мы соединяем клиентов с компаниями и передаём каждой стороне нужные сведения о записи. Мы не являемся стороной услуги, которую вам оказывает компания, не устанавливаем и не принимаем за неё оплату: цены и расчёты остаются между вами и компанией."
      ]
    ],
    [
      "Аккаунты",
      [
        "Вход выполняется по номеру телефона или электронной почте с одноразовым кодом. Вы отвечаете за сохранность доступа к этому номеру или ящику, поскольку именно через них можно войти в ваш аккаунт. Указывайте точные контакты: по ним компания связывается с вами насчёт записи."
      ]
    ],
    [
      "Записи и отзывы",
      [
        "Ваша запись — это запрос компании; она может принять или отклонить его, а также отменить подтверждённую запись, если не сможет вас принять. Явка, отмена и оплата услуги остаются между вами и компанией.",
        "Чтобы сервисом было удобно пользоваться компаниям, ограничено число записей аккаунта, одновременно ожидающих подтверждения, а также число кодов подтверждения на номер, почту и сеть.",
        "Оценить компанию можно только после того, как запись в ней отмечена завершённой. Отзывы должны отражать реальный опыт. Мы можем удалить поддельный, оскорбительный или нарушающий чьи-то права отзыв."
      ]
    ],
    [
      "Жалобы на материалы",
      [
        "Если вы считаете, что отзыв, страница компании или фото на Schedule.az нарушают ваши права или эти условия, напишите на legal@schedule.az, указав, что это за материал, где он находится и почему его следует удалить. Мы рассматриваем жалобы и удаляем материалы, нарушающие условия или закон."
      ]
    ],
    [
      "Права на материалы",
      [
        "Права на загруженные вами фото и тексты остаются за вами, а вы разрешаете нам показывать их на Schedule.az для работы каталога и записи. Не загружайте то, что не имеете права публиковать.",
        "Фотографии проверяются автоматически при загрузке, откровенные изображения отклоняются. Мы также можем удалить любое фото, не подходящее для открытого каталога компаний."
      ]
    ],
    [
      "Ответственность",
      [
        "Schedule.az предоставляется «как есть». Мы стараемся, чтобы записи были точными, а сайт доступным, но не гарантируем, что компания выполнит запись, и не отвечаем за её услуги, цены и поведение. В пределах, разрешённых законом, наша ответственность по любым претензиям, связанным с сервисом, ограничена суммой, которую вы напрямую заплатили нам за последние двенадцать месяцев, если такая есть."
      ]
    ],
    [
      "Изменение условий",
      [
        "Мы можем обновлять эти условия по мере развития продукта. Если изменение существенное, мы обновим дату выше и попросим согласиться с новой версией при следующем входе или записи."
      ]
    ],
    [
      "Контакты",
      [
        "Вопросы по условиям: legal@schedule.az."
      ]
    ]
  ]
},
} as unknown as Record<Locale, LegalDoc>;
