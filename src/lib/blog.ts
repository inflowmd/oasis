export type Block =
  | { type: "p" | "h2" | "h3" | "pull" | "note"; text: string }
  | { type: "ul" | "ol"; items: string[] };

export type BlogPost = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  date: string;
  author: string;
  readTime: string;
  cover: { src: string; alt: string };
  body: Block[];
};

// Text in blocks may use **bold** and [link text](/path) only.

// Published posts. Only add a post here once the practice has approved it.
export const posts: BlogPost[] = [
  {
    slug: "spider-veins-vs-varicose-veins",
    title: "Spider Veins vs. Varicose Veins: What\u2019s the Difference?",
    excerpt:
      "They often get lumped together, but they are not the same thing. How to tell them apart, why the difference matters, and when it\u2019s worth having your legs checked.",
    category: "Vein Care",
    date: "December 2026",
    author: "Dr. Steven Mehta",
    readTime: "5 min read",
    cover: {
      src: "/doctor-patient-conversation-preventive-cardiology.jpg",
      alt: "Doctor and patient talking during a consultation",
    },
    body: [
      { type: "p", text: "You notice a few thin red lines on your calf, or a bluish vein behind your knee that seems a little more raised than it used to be. Is it just cosmetic, or is your body telling you something? Spider veins and varicose veins often get lumped together, but they are not the same thing. Knowing the difference can help you decide whether it\u2019s simply a matter of appearance or worth a closer look." },
      { type: "h2", text: "What spider veins look like" },
      { type: "p", text: "Spider veins are small, thin veins that sit right at the surface of the skin. They often show up as fine red, blue or purple lines, or as little web-like or branching clusters. They are much smaller than varicose veins, usually less than a millimeter wide, and they lie flat rather than bulging. They are most common on the legs and face, though they can appear elsewhere. (Cleveland Clinic)" },
      { type: "p", text: "For most people, spider veins don\u2019t hurt. Cleveland Clinic notes that they are generally harmless and often purely cosmetic. Once in a while they can cause burning, itching or cramping, and that is a good reason to mention them to a doctor." },
      { type: "h2", text: "What varicose veins look like" },
      { type: "p", text: "Varicose veins are larger, enlarged veins that can look twisted, ropey or bumpy under the skin. They are usually wider than 3 millimeters and may appear blue, green or purple. They most often form on the legs, ankles and feet. (Cleveland Clinic)" },
      { type: "p", text: "Inside your leg veins are tiny one-way valves that help blood travel back up toward your heart. When those valves become weak or damaged, blood can flow backward and pool, which causes the vein to stretch and twist. (Mayo Clinic)" },
      { type: "h2", text: "Why the difference matters" },
      { type: "p", text: "The main difference isn\u2019t just size. It\u2019s what may be going on underneath." },
      { type: "p", text: "Varicose veins don\u2019t always cause symptoms, but when they do, people often describe:" },
      { type: "ul", items: [
        "An achy, heavy or tired feeling in the legs",
        "Swelling in the legs, ankles or feet",
        "Itching or burning around the vein",
        "Skin discoloration near the ankles",
      ] },
      { type: "p", text: "(Mayo Clinic, Society for Vascular Surgery)" },
      { type: "p", text: "Varicose veins can sometimes be an early sign of chronic venous insufficiency, a condition in which the leg veins have trouble moving blood back to the heart and which can get worse over time. (Cleveland Clinic) Complications are uncommon, but painful sores can form on the skin near varicose veins, mostly around the ankles. (Mayo Clinic)" },
      { type: "p", text: "It\u2019s also common to have both. Spider veins and varicose veins share some of the same risk factors, such as family history, pregnancy, hormonal changes and long hours of sitting or standing, and having one can be a sign you may develop the other. (Cleveland Clinic)" },
      { type: "h2", text: "When to get your legs checked" },
      { type: "p", text: "Consider a vein evaluation if:" },
      { type: "ul", items: [
        "Your veins ache, throb, itch or feel heavy",
        "Your legs or ankles swell often",
        "The skin near your ankles is changing color",
        "Self-care, like raising your legs and changing position often, hasn\u2019t helped",
        "You simply don\u2019t like how your veins look",
      ] },
      { type: "p", text: "That last one counts. Cleveland Clinic notes that being bothered by how your veins look is a good enough reason to talk to your doctor." },
      { type: "note", text: "If you have an open sore on your leg or ankle, or a vein that is bleeding, contact a healthcare provider promptly. For heavy bleeding, **call 911**." },
      { type: "p", text: "At Oasis Vein & Vitality, a vein evaluation starts with a conversation about your symptoms and health history. Dr. Steven Mehta then uses an in-office ultrasound to look at blood flow in your leg veins and find any valves that aren\u2019t working as they should. We\u2019re often able to do this ultrasound the same day, so you can talk through your results and options right away." },
      { type: "h2", text: "How each one is treated" },
      { type: "p", text: "Treatment depends on what the evaluation shows." },
      { type: "p", text: "For spider veins and small varicose veins, we offer [sclerotherapy](/aesthetics/sclerotherapy). Dr. Mehta uses a very fine needle to inject a solution into the vein, which causes it to close and gradually fade from view. A session usually takes 10 to 30 minutes, and some people need more than one." },
      { type: "p", text: "For larger varicose veins, we offer several minimally invasive, in-office [varicose vein treatments](/aesthetics/varicose-veins):" },
      { type: "ul", items: [
        "Varithena, an injectable foam used for varicose veins",
        "Radiofrequency ablation (RFA), which uses heat to close the vein",
        "VenaSeal, which uses a medical adhesive to seal the diseased vein closed",
        "Ambulatory phlebectomy, which removes surface varicose veins through tiny punctures in the skin",
      ] },
      { type: "p", text: "In each case, blood is rerouted to nearby healthy veins. Most patients return to normal daily activities the same day, and Dr. Mehta will give you specific aftercare instructions for your procedure." },
      { type: "h2", text: "Not sure which one you have?" },
      { type: "p", text: "You don\u2019t have to figure it out on your own. Whether your veins are mostly a cosmetic concern or are making your legs feel heavy and tired, an evaluation can give you a clear answer and a plan that fits you. To ask about a vein consultation with Dr. Mehta at our Scottsdale office, [contact Oasis Vein & Vitality](/contact) or call (480) 720-7044." },
    ],
  },
  {
    slug: "how-to-measure-blood-pressure-at-home",
    title: "How to Measure Blood Pressure at Home (and Make the Numbers Useful)",
    excerpt:
      "A single high reading doesn\u2019t tell the whole story. How to choose a cuff, take readings you can compare, and bring your clinician a log that shows the pattern.",
    category: "Cardiovascular",
    date: "December 2026",
    author: "Dr. Steven Mehta",
    readTime: "3 min read",
    cover: {
      src: "/heart-monitoring-preventive-cardiology-scottsdale.webp",
      alt: "Heart monitoring for preventive cardiology in Scottsdale",
    },
    body: [
      { type: "p", text: "You check your blood pressure after a hurried morning and get a higher number than you expected. Later, it\u2019s lower. Which reading should you bring to your next appointment? Both, with a note about how and when you took them. A series of readings taken the same way can help your clinician see a pattern that a single office visit might miss." },
      { type: "h2", text: "Start with the right cuff" },
      { type: "p", text: "Choose a validated automatic upper-arm monitor with a cuff that fits the circumference of your arm. Wrist and finger monitors generally give less reliable readings. Bring your monitor to a visit so your care team can check your technique and compare it with their equipment." },
      { type: "h2", text: "Make each reading comparable" },
      { type: "ol", items: [
        "Wait at least 30 minutes after exercise, caffeine or smoking. Empty your bladder first.",
        "Sit quietly for at least five minutes with your back supported, feet flat and legs uncrossed.",
        "Put the cuff on your bare upper arm and rest your arm on a table so the cuff sits at heart level. Stay quiet and still while the monitor runs.",
        "Take two readings, one minute apart. Write down both, along with the date and time. Follow your clinician\u2019s advice about when and how often to measure.",
      ] },
      { type: "h2", text: "Bring a log, not just your highest reading" },
      { type: "p", text: "A paper notebook or your monitor\u2019s memory is enough. Show your clinician your typical readings as well as the outliers. If something was different that day, such as a missed medication dose, note it. Ask what range is appropriate for you and when they want you to call. Don\u2019t change or stop a prescribed medicine based on your home readings without speaking to your clinician." },
      { type: "note", text: "If your blood pressure is above 180 systolic or above 120 diastolic and you have symptoms such as chest pain, shortness of breath, weakness, vision changes or trouble speaking, **call 911**. Don\u2019t wait for another reading. If you have no symptoms, wait at least one minute and check again. If either number is still above that threshold, contact a healthcare professional immediately." },
      { type: "p", text: "For a routine conversation about blood pressure and longer-term heart health, [contact Oasis Vein & Vitality](/contact) to inquire about care with Dr. Steven Mehta in Scottsdale or Prescott." },
      { type: "p", text: "Clinical references: [American Heart Association: Home Blood Pressure Monitoring](https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings/monitoring-your-blood-pressure-at-home) and [CDC: Measuring Your Blood Pressure](https://www.cdc.gov/high-blood-pressure/measure/index.html)." },
    ],
  },
];

export const categories: string[] = ["All", ...Array.from(new Set(posts.map((p) => p.category)))];

export function getPost(slug: string) {
  return posts.find((p) => p.slug === slug);
}

// Not published: drafts and placeholders kept for later. They are not routed or listed.
export const unpublishedPosts = [

  {
    slug: "why-your-longevity-doctor-should-be-a-cardiologist",
    title: "Why Your Longevity Doctor Should Be a Cardiologist",
    excerpt:
      "The longevity field has exploded with practitioners from many backgrounds. Most underweight the system that drives the most preventable cause of death — and the one whose interpretation most depends on training.",
    category: "Longevity Science",
    date: "May 2026",
    author: "Dr. Steven Mehta",
    readTime: "6 min read",
    body: [
      { type: "p", text: "Longevity medicine has, in the last few years, gone from a fringe interest to a category. Clinics have multiplied. Memberships have proliferated. The promises have grown. And so, fairly, has the public's confusion about what makes one practice meaningfully different from another." },
      { type: "p", text: "There is a quiet, structural answer that doesn't get nearly enough attention: the difference between practices is, very often, the training of the physician — and in particular, whether that physician spent years inside the cardiovascular system before stepping into longevity work." },
      { type: "h2", text: "The cardiovascular system as health infrastructure" },
      { type: "p", text: "It is tempting to treat cardiovascular health as one pillar among several — heart, brain, metabolism, hormones, body composition — like a row of equally weighted pillars under a roof. That is a useful simplification. It is also a clinically misleading one." },
      { type: "p", text: "The cardiovascular system is not a pillar. It is the substrate. Vascular integrity is what allows every other organ system to function. The brain runs on cerebrovascular flow. Kidney health is largely vascular health expressed downstream. Sexual function reflects endothelial function in tissues exquisitely sensitive to it. Metabolic disease and vascular inflammation reinforce each other in a tight loop. Even cellular aging — at the level of the mitochondrion — is profoundly shaped by how efficiently each cell receives oxygen, nutrients, and signaling molecules through the bloodstream." },
      { type: "p", text: "When the cardiovascular system deteriorates, everything downstream follows. Which is to say: the most decisive thing a longevity physician can do for a patient's healthspan is intervene early in the cardiovascular system itself. Everything else is amplified or limited by what is happening in the arteries." },
      { type: "pull", text: "When the cardiovascular system deteriorates, everything downstream follows. Which is to say: the most decisive thing a longevity physician can do for a patient's healthspan is intervene early in the cardiovascular system itself." },
      { type: "h2", text: "What an interventional cardiologist sees that others don't" },
      { type: "p", text: "Most longevity physicians come from backgrounds in family medicine, emergency medicine, or naturopathic training. They are competent, well-meaning, and capable of running thoughtful protocols. They also approach the cardiovascular system from the outside in — through panels of numbers and population guidelines designed for risk stratification, not for individual interpretation." },
      { type: "p", text: "An interventional cardiologist comes at the same data from the inside out. After years of placing stents, opening blocked arteries, and treating heart attacks in real time, the cardiologist has internalized something the panels can only approximate: what arterial walls actually look like at different stages of disease. What the numbers feel like when they are quietly heading somewhere bad. Which patterns are reassuring on paper and unsettling in context." },
      { type: "p", text: "The same lipid panel, ordered by two physicians with these different backgrounds, is read very differently. One sees cholesterol numbers. The other sees the arterial wall." },
      { type: "h2", text: "The credentialing gap in longevity medicine" },
      { type: "p", text: "There is also a more practical, less philosophical issue: clinical authority. Modern longevity protocols increasingly involve agents — peptides, hormone therapies, GLP-1 medications, off-label cardiovascular drugs — whose interactions with the cardiovascular system are non-trivial. The supervising physician's training shapes whether those interactions are anticipated or discovered after the fact." },
      { type: "p", text: "A board-certified cardiologist has the credentials to interpret advanced cardiac imaging, prescribe and monitor cardiovascular medications, and manage the complex polypharmacy that real longevity protocols can involve. Many functional medicine and naturopathic providers offer valuable services. They operate, however, with a fundamentally different scope of training — particularly when the cardiovascular system is the substrate beneath the protocol." },
      { type: "p", text: "This is not a credentials argument for its own sake. It is a clinical-safety argument. When the protocol is good, the credentials don't matter much. When the protocol drifts into edges — and over a decade of care, every protocol does — the credentials are what catch the drift." },
      { type: "h2", text: "Why this matters for patients" },
      { type: "p", text: "Patients evaluating a longevity practice are usually told to look at the menu of services, the diagnostic panel, the technology, the office. Those things matter. They matter less than the question of who is actually responsible for the decisions that will shape your cardiovascular trajectory over the next thirty years." },
      { type: "p", text: "Longevity medicine, done well, is mostly cardiovascular medicine done early. The earlier it is done, the more the work shifts from rescue to prevention — and prevention requires a physician who can read the signals at the stage where they are still subtle. That is what cardiology training, applied to longevity, actually offers." },
      { type: "p", text: "When you choose a longevity physician, choose one who has spent time inside the system that drives the disease longevity medicine exists to prevent. The technology will follow. The credentials will not." },
    ],
  },
  {
    slug: "what-your-coronary-calcium-score-actually-means",
    title: "What Your Coronary Calcium Score Actually Means",
    excerpt:
      "It is one of the most useful single tests in preventive cardiology — and one of the most misinterpreted. A practical guide to the numbers, the limits, and what comes next.",
    category: "Cardiovascular",
    date: "April 2026",
    author: "Dr. Steven Mehta",
    readTime: "5 min read",
    body: [
      { type: "p", text: "A short post placeholder for the SEO index — full article forthcoming." },
    ],
  },
  {
    slug: "apob-vs-ldl-what-cardiologists-actually-measure",
    title: "ApoB vs LDL — What Cardiologists Actually Measure",
    excerpt:
      "The standard lipid panel tells one story. A more honest answer about cardiovascular risk lives a level deeper. Why ApoB has quietly become the metric to watch.",
    category: "Diagnostics",
    date: "April 2026",
    author: "Dr. Steven Mehta",
    readTime: "5 min read",
    body: [
      { type: "p", text: "A short post placeholder for the SEO index — full article forthcoming." },
    ],
  }
];
