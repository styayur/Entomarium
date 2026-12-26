"""Entomarium morphology knowledge base (spec P3) — hand-authored, consensus-level.

Source basis: standard entomology reference works (Gullan & Cranston, "The Insects:
An Outline of Entomology"; Grimaldi & Engel, "Evolution of the Insects"; Triplehorn
& Johnson, "Borror and DeLong's Introduction to the Study of Insects"). These are
textbook-consensus generalisations, NOT expert-reviewed per-specimen claims.

Every feature is graded so the app never presents a common-but-not-universal trait
as an absolute rule (spec 6). Content is marked verification="curated-consensus".
"""
from __future__ import annotations

# --- Trait vocabulary (spec 6) -------------------------------------------------
TRAIT_GROUPS = {
    "wings": {
        "scaled": {"zh": "鳞翅", "en": "scaled wings", "grade": "common-not-universal",
                   "note_zh": "蝶蛾翅面通常密布重叠的鳞片。透翅蛾可有大片透明翅区。",
                   "note_en": "Most butterflies and moths have overlapping wing scales. Clearwing moths may have broad transparent areas."},
        "elytra": {"zh": "鞘翅", "en": "elytra (hardened forewings)", "grade": "defining-for-Coleoptera",
                   "note_zh": "前翅角质化为鞘翅，是鞘翅目定义特征；飞行时后翅自鞘翅下伸出。",
                   "note_en": "Hardened forewings — defining for Coleoptera; membranous hindwings fold beneath."},
        "hemelytra": {"zh": "半鞘翅", "en": "hemelytra", "grade": "common-not-universal",
                      "note_zh": "基部革质端部膜的半鞘翅见于多数异翅类，但非全部半翅目（如蝉、蚜为均质膜翅）。",
                      "note_en": "Partly thickened forewings occur in many Heteroptera but NOT all Hemiptera (aphids/cicadas have uniform membranous wings)."},
        "membranous": {"zh": "膜质翅", "en": "membranous wings", "grade": "auxiliary",
                      "note_zh": "透明膜质翅广泛见于多目，不能单独定目。",
                      "note_en": "Transparent membranous wings occur across many orders — never diagnostic alone."},
        "halteres": {"zh": "平衡棒", "en": "halteres", "grade": "defining-for-Diptera",
                    "note_zh": "后翅退化为一对平衡棒是双翅目定义特征。",
                    "note_en": "Reduced hindwings as halteres define Diptera."},
        "two_pairs": {"zh": "两对翅", "en": "two pairs of wings", "grade": "auxiliary", "note_zh": "多数有翅昆虫具两对翅。", "note_en": "Most winged insects have two pairs."},
        "venation_net": {"zh": "网状翅脉", "en": "dense net-like venation", "grade": "auxiliary",
                        "note_zh": "翅脉繁密呈网状，见于蜻蜓、蚁蛉等，非单一目特征。",
                        "note_en": "Rich net venation appears in Odonata, Neuroptera and others — not single-order."},
        "roofed": {"zh": "翅覆叠如屋", "en": "roof-like folded wings", "grade": "auxiliary", "note_zh": "静止时翅斜覆背部，多见于部分蛾类与直翅目。", "note_en": "Wings held roof-like at rest; seen in many moths and Orthoptera."},
    },
    "antennae": {
        "filiform": {"zh": "丝状", "en": "filiform (thread-like)", "grade": "auxiliary", "note_zh": "各节近等粗；广泛分布。", "note_en": "Uniformly slender; widespread."},
        "clavate": {"zh": "棒状", "en": "clubbed", "grade": "common-not-universal",
                    "note_zh": "端部膨大成棒，常见于蝶类，但蛾类多为丝状或羽状——不可单凭棒状判定为蝶。",
                    "note_en": "Knobbed tip is common in butterflies but many moths are filamentous/feathery — not conclusive for 'butterfly'."},
        "plumose": {"zh": "羽毛状", "en": "plumose (feathery)", "grade": "auxiliary", "note_zh": "常见于雄性蛾类及部分蚊类。", "note_en": "Common in male moths and some mosquitoes."},
        "geniculate": {"zh": "膝状", "en": "geniculate (elbowed)", "grade": "common-not-universal",
                      "note_zh": "触角在柄节之后明显弯折。工蚁常具此特征，不能据此概括整个膜翅目。",
                      "note_en": "The antenna bends sharply beyond the scape. Common in worker ants, this varies across Hymenoptera."},
        "serrat": {"zh": "锯齿状", "en": "serrate (saw-toothed)", "grade": "auxiliary", "note_zh": "见于部分甲虫。", "note_en": "Seen in some beetles."},
        "lamellate": {"zh": "鳃叶状", "en": "lamellate (club with plates)", "grade": "auxiliary", "note_zh": "金龟子等的端部片状鳃叶。", "note_en": "Plate-tipped club of scarab beetles."},
        "moniliform": {"zh": "念珠状", "en": "moniliform (bead-like)", "grade": "common-not-universal",
                      "note_zh": "节呈珠状，见于白蚁等；有翅白蚁常念珠状、有翅蚂蚁多为膝状，可作辅助区分。",
                      "note_en": "Bead-like segments — alate termites are moniliform vs. elbowed alate ants; an aid, not proof."},
        "aristate": {"zh": "具芒状", "en": "aristate", "grade": "auxiliary",
                     "note_zh": "许多蝇类的触角末部膨大，侧面伸出触角芒。刚毛状触角则整体向端部变细。",
                     "note_en": "Many flies bear a bristle on the side of an enlarged antennal segment. In setaceous antennae the whole antenna tapers."},
    },
    "legs": {
        "cursorial": {"zh": "奔跑足", "en": "cursorial legs", "grade": "auxiliary", "note_zh": "适于奔跑，如蜚蠊的足。", "note_en": "Adapted for running, as in cockroaches."},
        "saltatorial": {"zh": "跳跃足", "en": "jumping (hind) legs", "grade": "common-not-universal",
                       "note_zh": "后足腿节膨大有助于跳跃。蝗虫、蟋蟀和部分甲虫都有跳跃足。",
                       "note_en": "An enlarged hind femur helps with jumping. Grasshoppers, crickets and some beetles have jumping legs."},
        "raptorial": {"zh": "捕捉足", "en": "raptorial forelegs", "grade": "defining-supporting-Mantodea",
                     "note_zh": "前足特化为捕捉猎物的螯状结构，是螳螂的强特征（部分猎蝽亦趋同）。",
                     "note_en": "Predatory raptorial forelegs — strong for Mantodea (convergent in some assassin bugs)."},
        "natatorial": {"zh": "游泳足", "en": "swimming legs", "grade": "auxiliary", "note_zh": "扁平如桨，见于水生甲虫等。", "note_en": "Flattened oar-like legs in aquatic beetles etc."},
        "fossorial": {"zh": "开掘足", "en": "fossorial (digging) legs", "grade": "auxiliary", "note_zh": "宽扁具齿，适于掘土。", "note_en": "Broad toothed digging legs."},
        "corbicula": {"zh": "花粉篮", "en": "corbicula (pollen basket)", "grade": "common-not-universal",
                     "note_zh": "蜜蜂工蜂用后足胫节外侧的花粉篮运粉。部分蜂类用毛刷等其他结构运粉。",
                     "note_en": "Honey bee workers pack pollen into a basket on the outer hind tibia. Other bees may use brushes of hairs."},
    },
    "body": {
        "head_thorax_abdomen": {"zh": "头胸腹三段", "en": "head/thorax/abdomen", "grade": "defining-insect",
                               "note_zh": "典型成虫的身体分头、胸、腹三部，胸部有三对足。部分幼虫不具胸足。",
                               "note_en": "A typical adult has a head, thorax and abdomen, with three pairs of thoracic legs. Some larvae lack these legs."},
        "compound_eyes": {"zh": "复眼", "en": "compound eyes", "grade": "auxiliary", "note_zh": "多数成虫具复眼。", "note_en": "Most adults have compound eyes."},
        "wasp_waist": {"zh": "腹柄细腰", "en": "constricted 'wasp waist'", "grade": "common-not-universal",
                      "note_zh": "腹基部缢缩成细腰见于针尾部多数，但锯蜂等广腰亚目无细腰——不可谓所有膜翅目皆细腰。",
                      "note_en": "A petiole 'waist' occurs in most Apocrita but NOT sawflies (Symphyta, broad-waisted) — never 'all Hymenoptera'."},
        "cerci": {"zh": "尾须", "en": "cerci", "grade": "auxiliary", "note_zh": "腹部末端一对附肢，如革翅目的钳状尾须。", "note_en": "Terminal appendages — e.g. the forceps-like cerci of earwigs."},
        "ovipositor": {"zh": "产卵器", "en": "ovipositor", "grade": "auxiliary", "note_zh": "雌性产卵结构，部分特化为螫针或刺器。", "note_en": "Female egg-laying organ; modified into stingers in some."},
        "sclerite_pattern": {"zh": "体壁与斑纹", "en": "integument and colour pattern", "grade": "unreliable-alone",
                            "note_zh": "体色与斑纹极易趋同（拟态），不可单独用于定目。",
                            "note_en": "Colour is highly convergent (mimicry) — never sufficient for order-level ID."},
    },
}

# --- Per-order diagnostic cards (feeds taxonomy quiz explanations) ------------
ORDER_DIAG = {
    "Lepidoptera": {
        "zh": "鳞翅目", "en": "Lepidoptera",
        "features_zh": ["两对翅覆鳞片", "虹吸式口器常卷曲", "完全变态（卵-幼虫-蛹-成虫）", "幼虫多为毛虫具腹足"],
        "features_en": ["Two pairs of scale-covered wings", "Coiled siphoning proboscis", "Holometabolous (caterpillar → pupa)", "Larvae with prolegs"],
        "caveat_zh": "蛾类触角未必棒状；部分类群鳞片稀少。",
        "caveat_en": "Moths often lack clubbed antennae; some groups have reduced scales.",
    },
    "Hymenoptera": {
        "zh": "膜翅目", "en": "Hymenoptera",
        "features_zh": ["有翅成虫的前后翅常以翅钩相连", "有咀嚼式或嚼吸式口器", "细腰亚目腹基部缢缩", "完全变态"],
        "features_en": ["Hooks couple the two wing pairs in typical winged adults", "Chewing or chewing-lapping mouthparts", "A constricted waist in Apocrita", "Complete metamorphosis"],
        "caveat_zh": "锯蜂为广腰无细腰；工蚁/部分种类无翅。",
        "caveat_en": "Sawflies are broad-waisted; many castes are wingless.",
    },
    "Coleoptera": {
        "zh": "鞘翅目", "en": "Coleoptera",
        "features_zh": ["前翅特化为坚硬鞘翅，静止时中线相接", "后翅膜质折叠其下", "口器咀嚼式", "完全变态"],
        "features_en": ["Hardened elytra meeting on a midline suture", "Membranous hindwings folded beneath", "Chewing mouthparts", "Holometabolous"],
        "caveat_zh": "部分甲虫鞘翅短或退化（如隐翅虫、萤火虫雌虫）。",
        "caveat_en": "Some beetles have short or reduced elytra (rove beetles, some fireflies).",
    },
    "Diptera": {
        "zh": "双翅目", "en": "Diptera",
        "features_zh": ["一对飞行前翅，后翅特化为平衡棒", "完全变态，幼虫无胸足", "口器多样，如刺吸式或舐吸式"],
        "features_en": ["One pair of flight wings with halteres in place of hindwings", "Complete metamorphosis with legless larvae", "Diverse mouthparts including piercing and sponging types"],
        "caveat_zh": "平衡棒细小需放大观察；部分种类翅退化。",
        "caveat_en": "Halteres are small and need magnification; some species are wingless.",
    },
    "Odonata": {
        "zh": "蜻蜓目", "en": "Odonata",
        "features_zh": ["复眼大，触角短而细，两对翅有网状翅脉", "成虫捕食，具咀嚼式口器", "不完全变态，稚虫水生"],
        "features_en": ["Large eyes, short bristle-like antennae and two pairs of net-veined wings", "Adults are predators with chewing mouthparts", "Incomplete metamorphosis with aquatic nymphs"],
        "caveat_zh": "豆娘和蜻蜓同属蜻蜓目。观察前后翅基部形状，单凭停栖时的翅姿容易误判。",
        "caveat_en": "Dragonflies and damselflies both belong here. Compare the wing bases. Resting posture alone can mislead.",
    },
    "Orthoptera": {
        "zh": "直翅目", "en": "Orthoptera",
        "features_zh": ["后足腿节常膨大，前翅常呈革质覆翅", "多具发音或听觉器官", "不完全变态"],
        "features_en": ["Often enlarged hind femora and leathery forewings", "Many have sound-producing or hearing organs", "Incomplete metamorphosis"],
        "caveat_zh": "部分种类翅退化或短。",
        "caveat_en": "Wings may be shortened or lost in some species.",
    },
    "Hemiptera": {
        "zh": "半翅目", "en": "Hemiptera",
        "features_zh": ["刺吸式口器，分节的下唇包围口针形成喙", "许多异翅类的前翅为半鞘翅", "不完全变态"],
        "features_en": ["A segmented beak enclosing piercing stylets", "Many true bugs have partly hardened forewings", "Incomplete metamorphosis"],
        "caveat_zh": "蝽类的喙常从头前下方伸出。蝉和蚜虫的喙基部更靠后，翅的质地也有差异。",
        "caveat_en": "The beak arises farther back under the head in cicadas and aphids than in true bugs. Wing texture also varies.",
    },
    "Mantodea": {
        "zh": "螳螂目", "en": "Mantodea",
        "features_zh": ["带刺的捕捉足，头部呈三角形且活动自如", "前胸常较长", "有翅成虫前翅常增厚", "捕食性"],
        "features_en": ["Spiny grasping forelegs and a mobile triangular head", "Often an elongated prothorax", "Winged adults often have thickened forewings", "Predatory habits"],
        "caveat_zh": "螳蛉也有捕捉足和长前胸。查看翅质与翅脉，静态照片无法显示头部活动幅度。",
        "caveat_en": "Mantidflies also have grasping legs and a long prothorax. Check wing texture and venation. A still photo cannot show head movement.",
    },
    "Blattodea": {
        "zh": "蜚蠊目", "en": "Blattodea",
        "features_zh": ["常见类型体扁平，宽大的前胸背板遮住头部", "蜚蠊常具长丝状触角", "白蚁常具念珠状触角"],
        "features_en": ["A flattened body with a broad shield over the head in common forms", "Long thread-like antennae in many cockroaches", "Bead-like antennae in termites"],
        "caveat_zh": "白蚁也属于本目，不能把典型蜚蠊体型套用到白蚁。观察腰部与触角可帮助区分白蚁和蚂蚁。",
        "caveat_en": "Termites belong here but differ from typical cockroaches. Compare waist and antennae to separate termites from ants.",
    },
    "Phasmatodea": {
        "zh": "竹节虫目", "en": "Phasmatodea (Phasmida)",
        "features_zh": ["许多种类体形如枝条，部分体宽扁似叶", "足的形态随类群而异", "植食性", "不完全变态"],
        "features_en": ["Many resemble twigs while some have broad leaf-like bodies", "Leg shape varies", "Herbivorous", "Incomplete metamorphosis"],
        "caveat_zh": "部分螽斯亦拟态枝叶，勿仅凭体型定目。",
        "caveat_en": "Some katydids mimic foliage; body shape alone is not definitive.",
    },
    "Neuroptera": {
        "zh": "脉翅目", "en": "Neuroptera",
        "features_zh": ["膜质翅前缘常有多条横脉，触角显著", "触角可呈丝状或棒状", "完全变态", "幼虫多捕食性，如蚁蛉幼虫"],
        "features_en": ["Membranous wings often have many costal crossveins and antennae are conspicuous", "Thread-like or clubbed antennae", "Complete metamorphosis", "Many larvae are predators, including antlions"],
        "caveat_zh": "成虫与蜻蜓均网脉，区别在触角、翅姿与停栖姿态。",
        "caveat_en": "Adults can resemble Odonata; differ in antennae, wing posture, perching.",
    },
    "Dermaptera": {
        "zh": "革翅目", "en": "Dermaptera",
        "features_zh": ["腹部末端钳状尾须", "前翅短革质（覆翅）", "后翅扇状折叠", "不完全变态"],
        "features_en": ["Forceps-like cerci", "Short leathery tegmina", "Fan-folded hindwings", "Hemimetabolous"],
        "caveat_zh": "部分种类尾须不明显；无翅种类也存在。",
        "caveat_en": "Cerci may be reduced in some species; wingless forms exist.",
    },
}

# --- Simplified teaching dichotomy key (spec 7.4, explicitly educational) -----
# NOT a professional key. Nodes carry observable feature + fallback.
DICHOTOMY_KEY = {
    "intro_zh": "旧版检索仅供比较 12 个目中的典型成虫。结果是候选，缺少证据时请停止或退回。",
    "intro_en": "This legacy key compares typical adults of 12 orders. Results are candidates. Stop or backtrack when evidence is missing.",
    "start": "q_halteres",
    "nodes": {
        "q_halteres": {"zh": "是否只有一对功能翅、其后端具一对细小平衡棒？", "en": "One functional wing pair with small club-like halteres behind?",
                       "yes": {"goto": "leaf_Diptera"}, "no": {"goto": "q_elytra"},
                       "hint_zh": "放大胸部后端观察是否有短棒状结构。", "hint_en": "Magnify the rear of the thorax for tiny club structures."},
        "q_elytra": {"zh": "前翅是否角质化变硬成鞘翅、静止时在中线成一直线相接？", "en": "Forewings hardened into elytra meeting in a straight midline seam?",
                     "yes": {"goto": "leaf_Coleoptera"}, "no": {"goto": "q_scales"},
                     "hint_zh": "鞘翅下常藏折叠的膜质后翅。", "hint_en": "Membranous hindwings often fold under the elytra."},
        "q_scales": {"zh": "翅面是否明显覆有鳞片、常成鲜艳图案？", "en": "Wings evidently covered with scales forming patterns?",
                     "yes": {"goto": "leaf_Lepidoptera"}, "no": {"goto": "q_waist"},
                     "hint_zh": "放大翅面，寻找重叠的细小鳞片。避免触碰翅面。", "hint_en": "Magnify the wing to look for overlapping scales. Avoid touching the wing."},
        "q_waist": {"zh": "是否有两对由翅钩连接的膜质翅，或兼有膝状触角与明显腹柄？", "en": "Two pairs of membranous wings linked by hooks, or elbowed antennae with a distinct petiole?",
                    "yes": {"goto": "leaf_Hymenoptera"}, "no": {"goto": "q_raptorial"},
                    "hint_zh": "细腰见于多数蜂蚁，锯蜂除外。", "hint_en": "A waist fits most bees/ants but not sawflies."},
        "q_raptorial": {"zh": "是否有带刺的捕捉足、三角形头部和增厚的前翅？", "en": "Spiny grasping forelegs, a triangular head and thickened forewings?",
                        "yes": {"goto": "leaf_Mantodea"}, "no": {"goto": "q_cerci"},
                        "hint_zh": "螳蛉也有捕捉足和长前胸，注意前翅质地。", "hint_en": "Mantidflies also have grasping legs and a long prothorax. Check forewing texture."},
        "q_cerci": {"zh": "腹部末端是否有明显钳状尾须？", "en": "Distinct forceps-like cerci at abdomen tip?",
                    "yes": {"goto": "leaf_Dermaptera"}, "no": {"goto": "q_netwing"},
                    "hint_zh": "尾须形态因种而异。", "hint_en": "Cerci vary among species."},
        "q_netwing": {"zh": "翅脉是否极繁密呈网状、身体纤细大眼？", "en": "Very dense net-like venation, slender body, huge eyes?",
                      "yes": {"goto": "branch_odonata_neuroptera"}, "no": {"goto": "q_jump"},
                      "hint_zh": "再据触角与停栖姿态分蜻蜓/脉翅。", "hint_en": "Then separate Odonata/Neuroptera by antennae & posture."},
        "branch_odonata_neuroptera": {"zh": "触角短小呈刚毛状且复眼很大吗？", "en": "Tiny bristle-like antennae and very large eyes?",
                                      "yes": {"goto": "leaf_Odonata"}, "no": {"goto": "q_neuroptera"},
                                      "hint_zh": "看不清触角时请停止。", "hint_en": "Stop if the antennae are hidden."},
        "q_neuroptera": {"zh": "能否看到明显的丝状或棒状触角以及前缘多条横脉？", "en": "Conspicuous thread-like or clubbed antennae and many crossveins along the wing's leading edge?",
                         "yes": {"goto": "leaf_Neuroptera"}, "no": {"goto": "leaf_unresolved"},
                         "hint_zh": "仅凭网状翅脉无法确认。", "hint_en": "Net venation alone is insufficient."},
        "q_jump": {"zh": "后足腿节是否明显膨大善跳？", "en": "Hind femora enlarged for jumping?",
                    "yes": {"goto": "leaf_Orthoptera"}, "no": {"goto": "q_beak"},
                    "hint_zh": "跳甲也善跳，需结合翅型。", "hint_en": "Flea beetles also jump — check wing type."},
        "q_beak": {"zh": "头下方是否有分节的刺吸式喙？", "en": "A segmented piercing beak beneath the head?",
                    "yes": {"goto": "leaf_Hemiptera"}, "no": {"goto": "q_stick"},
                    "hint_zh": "涵盖蝉、蚜、蝽等。", "hint_en": "Covers cicadas, aphids, bugs."},
        "q_stick": {"zh": "身体是否极度细长拟态枯枝/叶片？", "en": "Extremely elongate stick/leaf-mimic body?",
                     "yes": {"goto": "leaf_Phasmatodea"}, "no": {"goto": "q_roach"},
                     "hint_zh": "部分螽斯也似叶，检查后足。", "hint_en": "Some katydids resemble leaves. Check the hind legs."},
        "q_roach": {"zh": "身体是否扁平，前胸背板遮盖头部，同时具长丝状触角？", "en": "Flattened body, a pronotal shield over the head and long thread-like antennae?",
                    "yes": {"goto": "leaf_Blattodea"}, "no": {"goto": "leaf_unresolved"},
                    "hint_zh": "仅检查典型蜚蠊，白蚁不适用。", "hint_en": "This checks for typical cockroaches only. Termites fall outside this step."},
    },
    "leaves": {k: {"zh": v["zh"], "en": v["en"]} for k, v in ORDER_DIAG.items()}
              | {"unresolved": {"zh": "证据不足，未定目", "en": "Insufficient evidence to assign an order"}},
}

COMPARISON_NOTES = {
    "bee_vs_hoverfly": {
        "zh": "蜜蜂有两对翅，工蜂后足有花粉篮。食蚜蝇只有一对飞行翅，后翅特化为平衡棒，触角常较短。翅可能重叠，不能只数照片中露出的翅。",
        "en": "Honey bees have two wing pairs. Workers have hind-leg pollen baskets. Hoverflies have one flight pair, halteres and often short antennae. Overlap can hide a second wing pair.",
        "basis": "wing pairs, antennae and halteres",
    },
    "wasp_vs_clearwing": {
        "zh": "胡蜂腹基部缢缩，前后翅以小钩连接。透翅蛾常有部分透明的窄前翅，外形酷似蜂。小钩或鳞片看不清时，不能凭黑黄条纹定目。",
        "en": "Yellowjackets have a narrow waist and hooks coupling the wing pairs. Clearwing moths often have narrow, partly clear forewings. If hooks and scales are hidden, yellow bands alone cannot settle the order.",
        "basis": "waist, wing coupling and scales",
    },
    "dragonfly_vs_antlion": {
        "zh": "蜻蜓复眼大，触角极短。蚁蛉成虫触角明显，末端常膨大，停栖时翅多呈屋脊状覆在背上。两者都有网状翅脉。",
        "en": "Dragonflies have large eyes and very short antennae. Adult antlions often have prominent clubbed antennae and rest with wings tented over the back. Both have net-veined wings.",
        "basis": "eye size, antennae and wing posture",
    },
    "beetle_vs_bug": {
        "zh": "瓢虫的鞘翅在背部直线相接，口器为咀嚼式。蝽科具刺吸式喙，成虫前翅末端通常为膜质。若虫还没有发育完全的翅。",
        "en": "Lady beetles have chewing mouthparts and hardened forewings meeting along a straight seam. Stink bugs have a piercing beak and adults usually have membranous forewing tips. Nymphs lack fully developed wings.",
        "basis": "adult forewings and mouthparts",
    },
    "butterfly_vs_moth": {
        "zh": "两者同属鳞翅目。这里只比较成虫。蛱蝶科触角末端常膨大，前足缩短，常收在胸下。夜蛾科常见丝状触角。若触角或足被遮挡，仅凭翅色或活动时间不足以定科。",
        "en": "Both are Lepidoptera. Compare adults here. Nymphalidae usually have clubbed antennae and reduced forelegs held close to the body. Noctuidae often have thread-like antennae. Colour and time of day alone cannot resolve family.",
        "basis": "adult antennal tips and foreleg reduction within the two named families",
    },
    "ant_vs_termite": {
        "zh": "工蚁触角多呈膝状，腰部缢缩。白蚁触角呈念珠状，腰部较宽。只有观察到有翅型时才比较翅长，白蚁前后翅近等长，蚂蚁前翅较长。",
        "en": "Worker ants typically have elbowed antennae and a narrow waist. Termites have bead-like antennae and a broad waist. Only compare wings in winged forms. Termite wing pairs are similar in length, while ant forewings are longer.",
        "basis": "antennae, waist and wing length in alates",
    },
    "cicada_vs_katydid": {
        "zh": "蝉有刺吸式喙和短触角，翅多为膜质。螽斯有咀嚼式口器，触角通常细长，后足适于跳跃。",
        "en": "Cicadas have a piercing beak, short antennae and typically membranous wings. Katydids have chewing mouthparts, usually long slender antennae and jumping hind legs.",
        "basis": "mouthparts, antennal length and hind legs",
    },
    "firefly_vs_soldierbeetle": {
        "zh": "两者都是鞘翅目。从背面观察，萤科的前胸背板常遮住头部，花萤科的头部通常外露。视角会造成遮挡，部分萤科成虫也不闪光。",
        "en": "Both are beetles. In dorsal view the pronotum usually conceals the head in Lampyridae and leaves it exposed in Cantharidae. Viewing angle matters, and some adult fireflies do not flash.",
        "basis": "adult head exposure relative to the pronotum in dorsal view",
    },
    "mantis_vs_mantisfly": {
        "zh": "螳螂和螳蛉都能有捕捉足和长前胸。螳螂成虫前翅常增厚，螳蛉成虫有两对膜质网脉翅。翅未发育或被遮挡时需更多证据。",
        "en": "Both may have grasping forelegs and a long prothorax. Adult mantises often have thickened forewings. Adult mantidflies have two pairs of membranous, net-veined wings. Hidden or undeveloped wings leave this comparison open.",
        "basis": "adult wing texture and venation, shared grasping forelegs",
    },
    "earwig_vs_rovebeetle": {
        "zh": "两者前翅都可能很短。蠼螋成虫腹末常有一对明显的尾铗。隐翅虫常有短鞘翅，外露的腹部可弯曲。若腹末被遮盖，不能排除尾铗。",
        "en": "Both can have short forewings. Adult earwigs typically bear terminal forceps. Rove beetles often have short elytra and an exposed flexible abdomen. A concealed abdominal tip leaves the forceps question open.",
        "basis": "terminal forceps and exposed abdominal segments",
    },
    "robberfly_vs_sphecidwasp": {
        "zh": "食虫虻有一对飞行翅，后翅特化为平衡棒，面部常具须状刚毛。泥蜂有两对翅，腹基部缢缩。背面照片可能看不清面部。",
        "en": "Robber flies have one flight pair, halteres and a facial brush of bristles. Sphecid wasps have two wing pairs and a narrow waist. Dorsal views can hide the face.",
        "basis": "halteres, mystax and waist",
    },
    "beefly_vs_bumblebee": {
        "zh": "蜂虻通常触角短，前翅一对，后翅为平衡棒。熊蜂触角较长，有两对翅。两者体表都可能多毛，翅重叠时需寻找其他线索。",
        "en": "Bee flies often have short antennae, one flight pair and halteres. Bumble bees have longer antennae and two wing pairs. Both may be hairy. Seek other clues if the wings overlap.",
        "basis": "wing pairs, halteres and relative antennal length",
    },
}

REFERENCE_WORKS = [
    "Gullan, P.J. & Cranston, P.S. — The Insects: An Outline of Entomology (5th ed.)",
    "Grimaldi, D. & Engel, M.S. — Evolution of the Insects (2005)",
    "Triplehorn, C.A. & Johnson, N.F. — Borror and DeLong's Introduction to the Study of Insects (7th ed.)",
    "NC State University — ENT 425 General Entomology (Bug Bytes and Insect Identification)",
]
