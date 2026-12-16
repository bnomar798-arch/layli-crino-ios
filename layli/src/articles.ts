import type { Locale } from './i18n'

export type Article = {
  id: string
  icon: string
  mins: number
  title: Record<Locale, string>
  excerpt: Record<Locale, string>
  body: Record<Locale, string[]>
}

export const ARTICLES: Article[] = [
  {
    id: 'regression-4m',
    icon: '🌙',
    mins: 4,
    title: {
      ar: 'انحدار النوم في 4 أشهر: واش صاري لطفلك؟',
      fr: 'Régression du sommeil à 4 mois : que se passe-t-il ?',
      en: 'The 4-month sleep regression: what is happening?',
    },
    excerpt: {
      ar: 'طفلك الذي كان ينام جيداً صار يستيقظ كل ساعة؟ غالباً هذا هو الانحدار — وكيف تتجاوزينه.',
      fr: 'Votre bébé qui dormait bien se réveille toutes les heures ? C’est probablement la régression — et comment la traverser.',
      en: 'Your baby who slept well now wakes every hour? It is probably the regression — and how to get through it.',
    },
    body: {
      ar: [
        'حوالي الشهر الرابع، يتغير نمط نوم طفلك جذرياً: دورات النوم عنده تصبح مثل دورات الكبار، مع فترات نوم خفيف أطول. ما كان نوماً عميقاً متصلاً يصبح نوماً أخف — فيستيقظ عند نهاية كل دورة ولا يستطيع الرجوع للنوم وحده بعد.',
        'هذا ليس تراجعاً في تعلم الطفل، بل تطور في دماغه. الخبر الجيد: إنه مؤقت، عادة من أسبوعين إلى ستة أسابيع، وبعدها يستقر النوم على نمط جديد أعمق من السابق.',
        'ما يساعد فعلاً: روتين مسائي ثابت، غرفة مظلمة وباردة نسبياً، ووضع الطفل في سريره وهو نائم جزئياً (آمناً على ظهره) حتى يتعلم الرجوع للنوم بنفسه. الرضاعة الليلية عند الحاجة طبيعية في هذا العمر ولا تعني فشلاً.',
        'تجنبي الحلول السريعة التي تخلق عادات صعبة لاحقاً (هزّ مستمر، نوم على الصدر دائماً). وإذا استمرت الاستيقاظات الشديدة أكثر من 6 أسابيع أو صاحبها حمى أو فقدان شهية، استشيري طبيب الأطفال.',
      ],
      fr: [
        'Vers 4 mois, le sommeil de votre bébé change profondément : ses cycles ressemblent enfin à ceux des adultes, avec des phases de sommeil léger plus longues. Ce qui était un sommeil profond continu devient un sommeil plus léger — il se réveille donc à la fin de chaque cycle et ne sait pas encore se rendormir seul.',
        'Ce n’est pas une régression des apprentissages, mais une maturation du cerveau. La bonne nouvelle : c’est temporaire, généralement deux à six semaines, puis le sommeil se stabilise sur un nouveau rythme plus profond.',
        'Ce qui aide vraiment : une routine du soir constante, une chambre sombre et plutôt fraîche, et coucher bébé sur le dos, encore un peu éveillé, pour qu’il apprenne à se rendormir seul. Les tétées nocturnes restent normales à cet âge.',
        'Évitez les solutions rapides qui créent des habitudes difficiles ensuite (bercement constant, dormir sur la poitrine). Si les réveils intenses durent plus de six semaines ou s’accompagnent de fièvre, consultez le pédiatre.',
      ],
      en: [
        'Around four months, your baby’s sleep pattern changes fundamentally: their sleep cycles finally resemble adult cycles, with longer light-sleep phases. What used to be deep continuous sleep becomes lighter sleep — so they wake at the end of each cycle and cannot yet fall back asleep alone.',
        'This is not a learning regression; it is brain maturation. The good news: it is temporary, usually two to six weeks, after which sleep settles into a deeper new pattern.',
        'What actually helps: a consistent evening routine, a dark and slightly cool room, and putting your baby down on their back while still a little awake so they learn to resettle themselves. Night feeds are normal at this age and are not a failure.',
        'Avoid quick fixes that become hard habits later (constant rocking, always sleeping on your chest). If intense wakings last more than six weeks or come with fever or appetite loss, see your pediatrician.',
      ],
    },
  },
  {
    id: 'wake-windows',
    icon: '☀️',
    mins: 5,
    title: {
      ar: 'نوافذ اليقظة حسب العمر: الدليل الكامل',
      fr: 'Fenêtres d’éveil par âge : le guide complet',
      en: 'Wake windows by age: the complete guide',
    },
    excerpt: {
      ar: 'كم يمكن لطفلك أن يبقى مستيقظاً قبل أن ينهار من التعب؟ جدول واضح من الولادة حتى 3 سنوات.',
      fr: 'Combien de temps bébé peut-il rester éveillé avant de s’effondrer de fatigue ? Un tableau clair de la naissance à 3 ans.',
      en: 'How long can your baby stay awake before overtiredness hits? A clear chart from birth to 3 years.',
    },
    body: {
      ar: [
        'نافذة اليقظة هي المدة المثالية بين الاستيقاظ وبداية القيلولة الجاية. قصيرة جداً تعني قيلولة سطحية، وطويلة جداً تعني طفلاً مفرط الإرهاق يبكي ويصعب تهدئته — لذلك التوقيت أدق من المدة أحياناً.',
        'من الولادة لشهر: 45–75 دقيقة يقظة. من 1–2 أشهر: 60–90 دقيقة. من 2–4 أشهر: 90–120 دقيقة. من الأساسيات أن النافذة الأولى في اليوم تكون الأقصر دائماً.',
        'من 4–6 أشهر: حوالي ساعتين إلى ساعتين ونصف مع 3 قيلولات. من 6–9 أشهر: 2.5–3 ساعات وقيلولتان غالباً. من 9–12 شهراً: 3–3.5 ساعات. بعد السنة: 3.5–4 ساعات، ثم قيلولة واحدة ما بين 15–18 شهراً.',
        'الأرقام متوسطات — طفلك قد يكون على الحافة العليا أو الدنيا بضعة أيام. راقبي إشارات التعب (فرك العينين، التثاؤب، التحديق الزائد) لأنها أصدق من الساعة أحياناً. لهذا ليلي يحسب من آخر استيقاظ حقيقي، ماشي من ساعة الحائط.',
      ],
      fr: [
        'La fenêtre d’éveil est la durée idéale entre le réveil et le début de la prochaine sieste. Trop courte : sieste superficielle. Trop longue : un bébé épuisé qui pleure et qu’on peine à calmer — le timing compte parfois plus que la durée.',
        'De la naissance à 1 mois : 45–75 minutes d’éveil. De 1 à 2 mois : 60–90 minutes. De 2 à 4 mois : 90–120 minutes. Retenez que la première fenêtre de la journée est presque toujours la plus courte.',
        'De 4 à 6 mois : environ 2 à 2 h 30 avec 3 siestes. De 6 à 9 mois : 2 h 30–3 h, souvent 2 siestes. De 9 à 12 mois : 3–3 h 30. Après 1 an : 3 h 30–4 h, puis une seule sieste vers 15–18 mois.',
        'Ce sont des moyennes — votre bébé peut être quelques jours au-dessus ou en dessous. Surveillez les signes de fatigue (frottement des yeux, bâillements, regard fixe) : parfois plus fiables que l’horloge. C’est pour ça que Layli calcule depuis le vrai dernier réveil, pas depuis l’heure du mur.',
      ],
      en: [
        'A wake window is the ideal stretch between waking and the next nap. Too short means a shallow nap; too long means an overtired baby who cries and is hard to settle — timing often matters more than duration.',
        'Birth to 1 month: 45–75 minutes awake. 1–2 months: 60–90 minutes. 2–4 months: 90–120 minutes. Remember the first window of the day is almost always the shortest.',
        '4–6 months: about 2–2.5 hours with 3 naps. 6–9 months: 2.5–3 hours, often 2 naps. 9–12 months: 3–3.5 hours. After one year: 3.5–4 hours, then a single nap around 15–18 months.',
        'These are averages — your baby may sit a few days above or below the range. Watch tiredness cues (eye rubbing, yawning, glazed stare): sometimes more honest than the clock. That is why Layli calculates from the actual last wake-up, not wall time.',
      ],
    },
  },
  {
    id: 'drop-nap',
    icon: '🌤️',
    mins: 4,
    title: {
      ar: 'التحول من قيلولتين إلى واحدة: متى وكيف؟',
      fr: 'Passer de 2 siestes à 1 : quand et comment ?',
      en: 'Dropping from two naps to one: when and how?',
    },
    body: {
      ar: [
        'أغلب الأطفال ينتقلون من قيلولتين إلى واحدة ما بين 15 و18 شهراً. الإشارة الصادقة ليست العمر وحده، بل نمط أسبوعين: قيلولة صباحية صارت قصيرة جداً أو ترفض، وقيلولة العصر تتأخر وتفسد نوم الليل.',
        'افعلوها تدريجياً على أسبوعين: قدّمي القيلولة الصباحية ربع ساعة كل يومين حتى تندمج في قيلولة منتصف اليوم، مع تقديم موعد النوم الليلي في الأيام الصعبة.',
        'أيام الانتقال فوضوية عاطفياً — طفل متعب بعد الظهر، ووالدان متعبان قبله. هذا طبيعي ويمر. القيلولة الواحدة الصحية عادة من ساعة لثلاث ساعات.',
        'إذا حدث الانتقال مبكراً جداً (قبل السنة) أو رفض الطفل القيلولة نهائياً مع بقاء تعب واضح، الأفضل مراجعة طبيب الأطفال قبل فرض الجدول الجديد.',
      ],
      fr: [
        'La plupart des enfants passent de 2 siestes à 1 entre 15 et 18 mois. Le vrai signal n’est pas l’âge seul, mais deux semaines de schéma : une sieste du matin devenue très courte ou refusée, et une sieste d’après-midi tardive qui gâche la nuit.',
        'Faites la transition progressivement sur deux semaines : avancez la sieste du matin d’un quart d’heure tous les deux jours jusqu’à la fusionner en une sieste de mi-journée, en avançant aussi le coucher les jours difficiles.',
        'Les jours de transition sont émotionnellement chaotiques — un enfant fatigué l’après-midi, des parents fatigués avant lui. C’est normal et ça passe. Une bonne sieste unique dure généralement 1 à 3 heures.',
        'Si la transition arrive très tôt (avant 1 an) ou si l’enfant refuse toute sieste tout en restant visiblement fatigué, mieux vaut consulter le pédiatre avant d’imposer le nouveau rythme.',
      ],
      en: [
        'Most children drop from two naps to one between 15 and 18 months. The honest signal is not age alone, but a two-week pattern: the morning nap becomes very short or refused, and the afternoon nap drifts late and ruins night sleep.',
        'Do it gradually over two weeks: move the morning nap 15 minutes earlier every two days until it merges into a midday nap, and bring bedtime earlier on hard days.',
        'Transition days are emotionally messy — a tired toddler in the afternoon, tired parents before that. That is normal and it passes. A healthy single nap usually lasts 1–3 hours.',
        'If the transition happens very early (before one year) or your child refuses all naps while still clearly tired, check with your pediatrician before forcing the new schedule.',
      ],
    },
    excerpt: {
      ar: 'طفلك يرفض قيلولة الصباح ويسهر لوقت متأخر؟ ربما حان وقت القيلولة الواحدة — هكذا يتم الانتقال بهدوء.',
      fr: 'Votre bébé refuse la sieste du matin et se couche trop tard ? Le moment de la sieste unique est peut-être venu — voici comment.',
      en: 'Your baby refuses the morning nap and crashes late? It may be time for one nap — here is how to transition gently.',
    },
  },
  {
    id: 'safe-sleep',
    icon: '🛡️',
    mins: 4,
    title: {
      ar: 'النوم الآمن للرضع: الأساسيات الخمس',
      fr: 'Sommeil sécurisé du nourrisson : les 5 essentiels',
      en: 'Safe infant sleep: the five essentials',
    },
    excerpt: {
      ar: 'على الظهر دائماً، سطح ثابت فارغ، غرفة باردة ومعتدلة — أساسيات توصي بها كل جهات طب الأطفال في العالم.',
      fr: 'Sur le dos toujours, surface ferme et vide, chambre fraîche — les bases recommandées par toutes les instances pédiatriques.',
      en: 'Back to sleep, firm empty surface, cool room — the basics recommended by pediatric bodies worldwide.',
    },
    body: {
      ar: [
        'أهم قاعدة: الطفل ينام على ظهره، على سطح ثابت ومستوٍ (سريره الخاص)، بلا وسائد ولا أغطية فضفاضة ولا ألعاب. هذه الوضعية وحدها تخفض خطر الموت المفاجئ بشكل كبير.',
        'الغرفة باردة قليلاً (18–20 درجة مئوية تقريباً) أحسن من الساخنة، وملابس خفيفة تكفي. تجنبي التدخين قرب الطفل تماماً — حتى بقايا الدخان على الملابس تزيد الخطر.',
        'مشاركة السرير تحمل مخاطر إضافية، خاصة مع التعب الشديد أو الأدوية أو الكحول. إذا كنتِ خائفة أن تنامي أثناء الرضاعة، أرضعي في مكان آمن ثم انقلي الطفل لسريره.',
        'اللهاية عند النوم مرتبطة بانخفاض المخاطر عند الرضع، لكنها اختيار الأهل — وما تحتاج قسراً إذا رفضها الطفل. أي شك في صحة الطفل أثناء النوم (تنفس غريب، حرارة، خمول) يستحق زيارة طبيب فوراً، ماشي تطبيق.',
      ],
      fr: [
        'Règle essentielle : bébé dort sur le dos, sur une surface ferme et plane (son propre lit), sans oreillers, couvertures lâches ni jouets. Cette position seule réduit fortement le risque de mort subite.',
        'Une chambre un peu fraîche (environ 18–20 °C) vaut mieux qu’une chambre chaude, avec des vêtements légers. Évitez totalement la fumée près de bébé — même les résidus sur les vêtements augmentent le risque.',
        'Le co-sleeping comporte des risques supplémentaires, surtout en cas de grande fatigue, de médicaments ou d’alcool. Si vous craignez de vous endormir pendant la tétée, allaitez dans un endroit sûr puis transférez bébé dans son lit.',
        'La tétine pendant le sommeil est associée à une baisse du risque chez le nourrisson, mais c’est le choix des parents — inutile de forcer si bébé la refuse. Tout doute sur la santé de l’enfant pendant son sommeil (respiration étrange, fièvre, léthargie) mérite une consultation immédiate, pas une application.',
      ],
      en: [
        'The core rule: baby sleeps on their back, on a firm flat surface (their own crib), with no pillows, loose blankets, or toys. This position alone greatly reduces sudden infant death risk.',
        'A slightly cool room (about 18–20°C / 65–68°F) is better than a hot one, with light clothing. Avoid smoke near the baby entirely — even residue on clothes raises risk.',
        'Bed-sharing carries extra risks, especially with extreme tiredness, medication, or alcohol. If you fear falling asleep while feeding, feed somewhere safe, then move baby to their crib.',
        'A pacifier at sleep is linked to lower risk for infants, but it is the parents’ choice — never force it if baby refuses. Any concern about your baby’s health during sleep (odd breathing, fever, lethargy) deserves an immediate doctor visit, not an app.',
      ],
    },
  },
]
