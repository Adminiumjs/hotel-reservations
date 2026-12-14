/**
 * The two review e-mails' words, in the eight languages the app ships: "How was your stay?" the day after
 * the check-out, and one reminder four days later. The layout is in `emails.ts`.
 *
 * EVERY LANGUAGE BUT ENGLISH IS AN UNREVIEWED DRAFT until a native speaker has read it. `{{…}}` are the outbox's
 * variables, left exactly as they are. `{{reviewLink}}` and `{{stopLink}}` are Adminium's own, made as it sends.
 */
import type { Tag } from "./labels.ts";

export interface ReviewMailWords {
  requestName: string;
  requestSubject: string;
  requestPre: string;
  heading: string;
  requestPara: string;
  reminderName: string;
  reminderSubject: string;
  /** The reminder's preheader and its sentence. */
  reminderPara: string;
  /** Each star link's words, one to five. */
  stars: readonly [string, string, string, string, string];
  starsHint: string;
  button: string;
  stop: string;
  stopNote: string;
  /** Where no stop link could be made: a way to say no all the same (LEG-4). */
  noStop: string;
  /** Sent only while the guest site shows reviews. */
  alike: string;
  /** The footer: the house and its postal address (LEG-15), and why the guest has it. */
  foot: string;
}

const FOOT = "{{appName}} · {{legal.business.address|}} · {{legal.business.phone|}} · {{legal.business.email|}}";

export const REVIEW_MAIL_WORDS: Record<Tag, ReviewMailWords> = {
  "en-US": {
    requestName: "Review request",
    requestSubject: "How was your stay at {{appName}}?",
    requestPre: "Tap a star and tell us how it went.",
    heading: "How was your stay, {{recipient.first_name}}?",
    requestPara: "You stayed with us in the {{room_type.name}}, {{stay.arrive.day_month}} to {{stay.depart.day_month}}. Tell other guests what it was like: it takes a minute.",
    reminderName: "Review reminder",
    reminderSubject: "One last question about your stay at {{appName}}",
    reminderPara: "Just this once more, then we won't ask about this stay again.",
    stars: ["1 star", "2 stars", "3 stars", "4 stars", "5 stars"],
    starsHint: "Tap a star to open the review page.",
    button: "Write a review",
    stop: "Stop review requests",
    stopNote: "One click. You don't need to sign in.",
    noStop: "Don't want these? Write to {{practice.email}} and we won't ask again.",
    alike: "We publish good reviews and bad alike.",
    foot: `${FOOT}. You are getting this because you stayed with us. We ask once, with one reminder.`,
  },
  "de-DE": {
    requestName: "Bewertungsanfrage",
    requestSubject: "Wie war Ihr Aufenthalt bei {{appName}}?",
    requestPre: "Tippen Sie auf einen Stern und erzählen Sie uns, wie es war.",
    heading: "Wie war Ihr Aufenthalt, {{recipient.first_name}}?",
    requestPara: "Sie waren bei uns zu Gast: {{room_type.name}}, {{stay.arrive.day_month}} bis {{stay.depart.day_month}}. Erzählen Sie anderen Gästen, wie es war: Es dauert nur eine Minute.",
    reminderName: "Bewertungserinnerung",
    reminderSubject: "Eine letzte Frage zu Ihrem Aufenthalt bei {{appName}}",
    reminderPara: "Nur noch dieses eine Mal, dann fragen wir zu diesem Aufenthalt nicht mehr.",
    stars: ["1 Stern", "2 Sterne", "3 Sterne", "4 Sterne", "5 Sterne"],
    starsHint: "Tippen Sie auf einen Stern, um die Bewertungsseite zu öffnen.",
    button: "Bewertung schreiben",
    stop: "Keine Bewertungsanfragen mehr",
    stopNote: "Ein Klick. Sie müssen sich nicht anmelden.",
    noStop: "Sie möchten diese E-Mails nicht? Schreiben Sie an {{practice.email}}, dann fragen wir nicht mehr.",
    alike: "Wir veröffentlichen gute wie schlechte Bewertungen.",
    foot: `${FOOT}. Sie erhalten diese E-Mail, weil Sie bei uns übernachtet haben. Wir fragen einmal und erinnern einmal.`,
  },
  "fr-FR": {
    requestName: "Demande d'avis",
    requestSubject: "Comment s'est passé votre séjour chez {{appName}} ?",
    requestPre: "Touchez une étoile et dites-nous comment cela s'est passé.",
    heading: "Comment s'est passé votre séjour, {{recipient.first_name}} ?",
    requestPara: "Vous avez séjourné chez nous : {{room_type.name}}, du {{stay.arrive.day_month}} au {{stay.depart.day_month}}. Dites aux autres voyageurs ce que vous en avez pensé : cela prend une minute.",
    reminderName: "Rappel de demande d'avis",
    reminderSubject: "Une dernière question sur votre séjour chez {{appName}}",
    reminderPara: "Une dernière fois, puis nous ne vous demanderons plus rien sur ce séjour.",
    stars: ["1 étoile", "2 étoiles", "3 étoiles", "4 étoiles", "5 étoiles"],
    starsHint: "Touchez une étoile pour ouvrir la page d'avis.",
    button: "Écrire un avis",
    stop: "Ne plus recevoir de demandes d'avis",
    stopNote: "Un clic. Inutile de vous connecter.",
    noStop: "Vous n'en voulez pas ? Écrivez à {{practice.email}} et nous ne vous demanderons plus rien.",
    alike: "Nous publions les bons avis comme les mauvais.",
    foot: `${FOOT}. Vous recevez cet e-mail parce que vous avez séjourné chez nous. Nous demandons une fois, avec un seul rappel.`,
  },
  "da-DK": {
    requestName: "Anmodning om anmeldelse",
    requestSubject: "Hvordan var dit ophold hos {{appName}}?",
    requestPre: "Tryk på en stjerne, og fortæl os, hvordan det var.",
    heading: "Hvordan var dit ophold, {{recipient.first_name}}?",
    requestPara: "Du boede hos os: {{room_type.name}}, {{stay.arrive.day_month}} til {{stay.depart.day_month}}. Fortæl andre gæster, hvordan det var: Det tager et minut.",
    reminderName: "Påmindelse om anmeldelse",
    reminderSubject: "Et sidste spørgsmål om dit ophold hos {{appName}}",
    reminderPara: "Kun én gang til, så spørger vi ikke mere om dette ophold.",
    stars: ["1 stjerne", "2 stjerner", "3 stjerner", "4 stjerner", "5 stjerner"],
    starsHint: "Tryk på en stjerne for at åbne anmeldelsessiden.",
    button: "Skriv en anmeldelse",
    stop: "Stop anmodninger om anmeldelser",
    stopNote: "Ét klik. Du behøver ikke logge ind.",
    noStop: "Vil du ikke have dem? Skriv til {{practice.email}}, så spørger vi ikke igen.",
    alike: "Vi offentliggør både gode og dårlige anmeldelser.",
    foot: `${FOOT}. Du får denne e-mail, fordi du har boet hos os. Vi spørger én gang og minder dig om det én gang.`,
  },
  "cs-CZ": {
    requestName: "Žádost o recenzi",
    requestSubject: "{{appName}}: jaký byl váš pobyt?",
    requestPre: "Klepněte na hvězdičku a napište nám, jaké to bylo.",
    heading: "Dobrý den, {{recipient.first_name}}, jaký byl váš pobyt?",
    requestPara: "Byli jste u nás ubytováni: {{room_type.name}}, {{stay.arrive.day_month}} až {{stay.depart.day_month}}. Napište ostatním hostům, jaké to bylo: zabere to minutu.",
    reminderName: "Připomínka recenze",
    reminderSubject: "{{appName}}: poslední otázka k vašemu pobytu",
    reminderPara: "Jen ještě jednou a pak už se na tento pobyt ptát nebudeme.",
    stars: ["1 hvězdička", "2 hvězdičky", "3 hvězdičky", "4 hvězdičky", "5 hvězdiček"],
    starsHint: "Klepnutím na hvězdičku otevřete stránku s recenzí.",
    button: "Napsat recenzi",
    stop: "Zastavit žádosti o recenze",
    stopNote: "Jedno kliknutí. Nemusíte se přihlašovat.",
    noStop: "Nechcete je dostávat? Napište na {{practice.email}} a už se ptát nebudeme.",
    alike: "Zveřejňujeme dobré i špatné recenze.",
    foot: `${FOOT}. Tento e-mail dostáváte, protože jste u nás byli ubytováni. Ptáme se jednou a jednou připomeneme.`,
  },
  "ar-EG": {
    requestName: "طلب تقييم",
    requestSubject: "كيف كانت إقامتك في {{appName}}؟",
    requestPre: "اضغط على نجمة وأخبرنا كيف كانت.",
    heading: "كيف كانت إقامتك يا {{recipient.first_name}}؟",
    requestPara: "أقمت لدينا في {{room_type.name}} من {{stay.arrive.day_month}} إلى {{stay.depart.day_month}}. أخبر الضيوف الآخرين برأيك: لن يستغرق ذلك سوى دقيقة.",
    reminderName: "تذكير بالتقييم",
    reminderSubject: "سؤال أخير عن إقامتك في {{appName}}",
    reminderPara: "هذه آخر مرة، ولن نسألك بعدها عن هذه الإقامة.",
    stars: ["نجمة واحدة", "نجمتان", "٣ نجوم", "٤ نجوم", "٥ نجوم"],
    starsHint: "اضغط على نجمة لفتح صفحة التقييم.",
    button: "اكتب تقييمًا",
    stop: "أوقف طلبات التقييم",
    stopNote: "نقرة واحدة. لا حاجة لتسجيل الدخول.",
    noStop: "لا تريد هذه الرسائل؟ اكتب إلى {{practice.email}} ولن نسألك مرة أخرى.",
    alike: "ننشر التقييمات الجيدة والسيئة على حد سواء.",
    foot: `${FOOT}. تصلك هذه الرسالة لأنك أقمت لدينا. نسأل مرة واحدة مع تذكير واحد.`,
  },
  "zh-CN": {
    requestName: "评价请求",
    requestSubject: "您在{{appName}}的住宿体验如何？",
    requestPre: "点一颗星，告诉我们您的感受。",
    heading: "{{recipient.first_name}}，您这次住得怎么样？",
    requestPara: "您入住了我们的{{room_type.name}}，{{stay.arrive.day_month}}至{{stay.depart.day_month}}。告诉其他客人您的感受：只需一分钟。",
    reminderName: "评价提醒",
    reminderSubject: "关于您在{{appName}}住宿的最后一个问题",
    reminderPara: "只再问这一次，之后我们不会再就这次住宿打扰您。",
    stars: ["1 星", "2 星", "3 星", "4 星", "5 星"],
    starsHint: "点一颗星即可打开评价页面。",
    button: "写评价",
    stop: "不再接收评价请求",
    stopNote: "点一下即可，无需登录。",
    noStop: "不想收到这类邮件？写信至 {{practice.email}}，我们就不会再问。",
    alike: "好评差评，我们一样发布。",
    foot: `${FOOT}。您收到这封邮件，是因为您在我们这里入住过。我们只问一次，并提醒一次。`,
  },
  "zh-TW": {
    requestName: "評價邀請",
    requestSubject: "您在{{appName}}的住宿體驗如何？",
    requestPre: "點一顆星，告訴我們您的感受。",
    heading: "{{recipient.first_name}}，您這次住得怎麼樣？",
    requestPara: "您入住了我們的{{room_type.name}}，{{stay.arrive.day_month}}至{{stay.depart.day_month}}。告訴其他旅客您的感受：只需一分鐘。",
    reminderName: "評價提醒",
    reminderSubject: "關於您在{{appName}}住宿的最後一個問題",
    reminderPara: "只再問這一次，之後我們不會再就這次住宿打擾您。",
    stars: ["1 顆星", "2 顆星", "3 顆星", "4 顆星", "5 顆星"],
    starsHint: "點一顆星即可開啟評價頁面。",
    button: "撰寫評價",
    stop: "不再接收評價邀請",
    stopNote: "點一下即可，無需登入。",
    noStop: "不想收到這類郵件？寫信至 {{practice.email}}，我們就不會再問。",
    alike: "好評負評，我們一樣刊登。",
    foot: `${FOOT}。您收到這封郵件，是因為您在我們這裡入住過。我們只問一次，並提醒一次。`,
  },
};
