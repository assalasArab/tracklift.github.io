/* ═══════════════════════════════════════════════════════════
   Nouveautés : à l'ouverture de l'appli, une fenêtre annonce la mise à jour
   (une seule fois par mise à jour et par téléphone). La plus récente en tête.
   ═══════════════════════════════════════════════════════════ */
import { i18n } from "./i18n.js?v=20261229a";
import { openSheet, esc, reducedMotion } from "./potes-ui.js?v=20261229a";

export const PATCHES = [
  {
    id: "2026-12-29a",
    fr: {
      title: "L'Arène dans la barre du bas",
      items: [
        "Nouveau bouton « Arène » en bas de l'écran : ton héros part directement dans le jeu 3D Arène de Fonte, sans code à copier.",
        "« Ouvrir l'Arène » dans la fenêtre du héros fait pareil. Le jeu a maintenant sa propre adresse, à part, pour que TrackLift reste léger."
      ]
    },
    en: {
      title: "The Arena in the bottom bar",
      items: [
        "New « Arena » button at the bottom of the screen: your hero goes straight into the 3D game Iron Arena, no code to copy.",
        "« Open the Arena » in the hero window does the same. The game now has its own address, so TrackLift stays light."
      ]
    }
  },
  {
    id: "2026-12-28b",
    fr: {
      title: "Ton héros part dans l'Arène de Fonte",
      items: [
        "Fenêtre du héros › « Envoyer mon perso vers l'Arène » : ton niveau, tes stats, ta tenue, tes armes, tes auras, ta coupe et ton visage partent dans le jeu 3D Arène de Fonte.",
        "Le perso envoyé est aussi gardé dans ton compte, pour le retrouver dans le jeu. Rien d'autre ne part : ni ton nom, ni ton e-mail."
      ]
    },
    en: {
      title: "Your hero heads to the Iron Arena",
      items: [
        "Hero window › « Send my hero to the Arena »: your level, stats, outfit, weapons, auras, haircut and face go into the 3D game Iron Arena.",
        "The hero you send is also kept in your account, so the game can find it. Nothing else goes: not your name, not your e-mail."
      ]
    }
  },
  {
    id: "2026-12-28a",
    fr: {
      title: "Ajouter en pote d'un geste, et l'appli Android s'enrichit",
      items: [
        "Touche quelqu'un dans un programme en commun, une séance de groupe, le planning ou un défi : sa fiche s'ouvre avec « Ajouter en pote » (ou « Voir sa page » si vous l'êtes déjà), sans quitter la page.",
        "Pendant la séance, une carte TrackLift reste sur l'écran verrouillé : l'exercice, la série, le repos qui défile, et les boutons « Série validée », « +30 s » et « Passer », sans déverrouiller.",
        "Le repos s'affiche en grand dans le volet des notifications et sur l'écran verrouillé, avec une barre qui avance (sur Android 16, le compteur apparaît aussi dans la barre d'état).",
        "Fin du repos : le téléphone vibre et sonne, même verrouillé ou dans la poche.",
        "Nouveau widget pour l'écran d'accueil : ta flamme, ta pesée du jour, ta prochaine séance et tes séances de la semaine. Pendant la séance, il montre l'exercice, le repos qui défile et les boutons « Série validée » et « +30 s ».",
        "Rappels : 30 min avant une séance de ton planning, le soir quand ta flamme va s'éteindre, et quand ton bilan de la semaine est prêt. Tout se règle dans le menu › Notifications.",
        "Samsung Health, montre et balance (par Santé Connect) : ta pesée remplit ton poids du jour, tes kcal dépensées s'affichent, tes courses et sorties vélo apparaissent sous tes séances, et ton cœur moyen pendant la séance est noté.",
        "Tes séances TrackLift partent aussi dans Santé Connect, et donc dans Samsung Health, si tu l'autorises dans « Santé et applis ».",
        "L'écran verrouillé, le widget, les rappels et Samsung Health demandent la nouvelle appli Android (2026.12.28a). Pour le widget : appui long sur l'écran d'accueil › Widgets › TrackLift."
      ]
    },
    en: {
      title: "Add friends in one tap, and more for the Android app",
      items: [
        "Tap someone in a shared program, a group session, the planner or a challenge: their card opens with « Add as friend » (or « See their page » if you already are), without leaving the page.",
        "During a workout, a TrackLift card stays on the lock screen: exercise, set, rest countdown, and « Set done », « +30 s » and « Skip » buttons, without unlocking.",
        "Rest shows big in the notification shade and on the lock screen, with a progress bar (on Android 16, the countdown also appears in the status bar).",
        "End of rest: the phone vibrates and rings, even locked or in your pocket.",
        "New home screen widget: your streak, today's weigh-in, your next workout and this week's workouts. During a workout, it shows the exercise, the rest countdown and the « Set done » and « +30 s » buttons.",
        "Reminders: 30 min before a planned session, in the evening when your streak is about to go out, and when your weekly report is ready. Set them in the menu › Notifications.",
        "Samsung Health, watch and scale (through Health Connect): your weigh-in fills today's weight, calories burned show up, your runs and rides appear under your sessions, and your average heart rate during the workout is saved.",
        "Your TrackLift workouts also go to Health Connect, and so to Samsung Health, if you allow it in « Health and apps ».",
        "The lock screen, widget, reminders and Samsung Health need the new Android app (2026.12.28a). For the widget: long-press the home screen › Widgets › TrackLift."
      ]
    }
  },
  {
    id: "2026-12-27a",
    fr: {
      title: "Saisie de série repensée, séance réorganisable",
      items: [
        "La dureté se note pendant que tu remplis la série, juste sous les reps et le poids : une seule bande de cases, touche (ou glisse jusqu'à) la rep où c'est devenu dur, ✓ si c'était facile jusqu'au bout.",
        "« + Série secondaire » sous la série : elle s'ouvre déjà remplie (plus légère), et tu peux en ajouter jusqu'à 4 à la suite pour un dégressif, chacune avec sa dureté. Tout s'enregistre d'un appui sur « Série validée ».",
        "« Revenir » remplace « Annuler » : la série précédente redevient la série en cours, avec ses valeurs, pour la corriger, la refaire ou la passer. Ça marche autant de fois que tu veux, série après série.",
        "Vue d'ensemble : glisse une carte vers la gauche pour retirer un exercice (avec « Annuler »), tiens ⋮⋮ pour changer l'ordre, « + » pour en ajouter un.",
        "Les propositions tiennent compte de l'ordre : un exercice fait en fin de séance la dernière fois n'est plus pénalisé s'il passe plus tôt cette fois.",
        "Les séries secondaires ne décalent plus les numéros (S1, Sec., S2…), et la barre des disques disparaît quand il n'y a rien à dessiner.",
        "Plus de message « Série enregistrée » par-dessus les boutons, et le repos tient sur une seule ligne.",
        "Ton héros s'affiche plus vite : dessins bien plus légers, préparés en avance et gardés sur le téléphone.",
        "Les petits titres en écriture à la main passent dans une écriture plus lisible."
      ]
    },
    en: {
      title: "Reworked set entry, reorderable session",
      items: [
        "Rate how hard it was while you fill in the set, right under reps and weight: one strip of boxes, tap (or slide to) the rep where it got hard, ✓ if it was easy to the end.",
        "« + Drop set » under the set: it opens already filled in (lighter), and you can add up to 4 in a row, each with its own rating. Everything is saved with one tap on « Set done ».",
        "« Back » replaces « Undo »: the previous set becomes the current one again, with its values, so you can fix it, redo it or skip it. It works as many times as you want, set after set.",
        "Overview: swipe a card left to remove an exercise (with « Undo »), hold ⋮⋮ to change the order, « + » to add one.",
        "Suggestions take the order into account: an exercise done at the end of the session last time is no longer penalised if it comes earlier this time.",
        "Drop sets no longer shift the set numbers (S1, Drop, S2…), and the plates bar is hidden when there is nothing to draw.",
        "No more « Set saved » message over the buttons, and the rest timer fits on one line.",
        "Your hero shows up faster: much lighter drawings, prepared ahead and kept on the phone.",
        "Small handwritten titles now use an easier-to-read font."
      ]
    }
  },
  {
    id: "2026-12-26g",
    fr: {
      title: "Chaque série notée, et annulable",
      items: [
        "Après chaque série, une carte reste affichée jusqu'à la suivante, même quand le repos est fini : touche le numéro de la rep où c'est devenu dur (ou ✓ si c'était facile jusqu'au bout).",
        "Appui par erreur sur « Série validée » ? Le bouton Annuler de cette carte remet la série en cours. À la fin de la séance, « Annuler la dernière série » fait pareil."
      ]
    },
    en: {
      title: "Every set rated, and undoable",
      items: [
        "After each set, a card stays on screen until the next one, even when the rest is over: tap the rep number where it got hard (or ✓ if it was easy to the end).",
        "Tapped « Set done » by mistake? The Undo button on that card makes it the current set again. At the end of the session, « Undo the last set » does the same."
      ]
    }
  },
  {
    id: "2026-12-26f",
    fr: {
      title: "Progression rangée en trois onglets",
      items: [
        "La page Progrès a trois onglets : Poids, Entraînement et Exercices. Chacun tient presque sur un écran.",
        "Mensurations, Sommeil et Objectifs s'ouvrent d'une touche, avec un résumé sur la ligne.",
        "Exercices : la charge max et le volume sont dans un même graphique, on passe de l'un à l'autre."
      ]
    },
    en: {
      title: "Progress sorted into three tabs",
      items: [
        "The Progress page has three tabs: Weight, Training and Exercises. Each one almost fits on one screen.",
        "Measurements, Sleep and Goals open with one tap, with a summary on the row.",
        "Exercises: max load and volume share one chart, switch from one to the other."
      ]
    }
  },
  {
    id: "2026-12-26e",
    fr: {
      title: "Caisses à thème et ouverture multiple",
      items: [
        "Le Coffre des cadeaux a maintenant trois caisses à thème : Animé, Jeux vidéo et Super-héros. Chacune a ses skins, ses auras et ses décors.",
        "Ouvre 3, 5 ou 10 coffres d'un coup : plus tu en ouvres, plus tu as de chances d'avoir un objet (+10 %, +15 %, +25 %).",
        "Les auras et les décors ne s'achètent plus avec des points : ils se gagnent dans les caisses (les couleurs de base restent offertes). Ceux que tu as déjà achetés restent à toi."
      ]
    },
    en: {
      title: "Themed cases and multi-open",
      items: [
        "The Gift chest now has three themed cases: Anime, Video games and Superheroes. Each one has its own skins, auras and backgrounds.",
        "Open 3, 5 or 10 chests at once: the more you open, the better your chance of an item (+10%, +15%, +25%).",
        "Auras and backgrounds can no longer be bought with points: you win them in the cases (basic colours stay free). The ones you already bought stay yours."
      ]
    }
  },
  {
    id: "2026-12-26d",
    fr: {
      title: "Boutique en cartes, appli plus rapide",
      items: [
        "L'appli s'ouvre beaucoup plus vite : son code reste sur ton téléphone, et les graphiques ou l'export Excel se chargent seulement quand tu t'en sers.",
        "La boutique montre des cartes avec l'image de chaque objet. Touche une carte : ton héros l'essaie dans le panneau du bas, avec le bouton pour l'acheter.",
        "La barre du bas reste visible dans Mon héros : tu passes d'une page à l'autre sans fermer la fenêtre.",
        "La boutique est rangée par sorte d'objet : épées et haches, dagues, arcs, bâtons, boucliers… et les tenues, skins, fonds et teintures aussi.",
        "Dans une sorte d'objet, les armes et tenues sont classées par niveau.",
        "« Seulement pour ma voie » cache les objets des autres classes. Décoche-le pour tout voir."
      ]
    },
    en: {
      title: "Shop cards, faster app",
      items: [
        "The app opens much faster: its code stays on your phone, and charts or the Excel export load only when you use them.",
        "The shop shows a card with a picture of each item. Tap a card: your hero tries it on in the bottom panel, with the button to buy it.",
        "The bottom bar stays visible in My hero: switch pages without closing the window.",
        "The shop is sorted by kind of item: swords and axes, daggers, bows, staves, shields… and outfits, skins, backgrounds and dyes too.",
        "Within a kind, weapons and outfits are grouped by level.",
        "“Only for my path” hides items from other classes. Untick it to see everything."
      ]
    }
  },
  {
    id: "2026-12-26c",
    fr: {
      title: "Planning et duel dans Potes, bilan à ton heure",
      items: [
        "Le planning s'utilise directement dans la page Potes : touche un jour, réponds aux invitations, prévois une séance, sans ouvrir de fenêtre.",
        "Touche une séance pour voir ses options (agenda, décaler, modifier). Le jour même, « Démarrer » est juste à côté.",
        "Duel de la semaine : touche l'avatar d'un pote pour le défier tout de suite. Tu peux annuler tant qu'il n'a pas répondu.",
        "Bilan de la semaine : choisis le jour et l'heure où tu le reçois, dans l'appli comme par e-mail (menu › Bilan de la semaine)."
      ]
    },
    en: {
      title: "Planner and duel in Friends, summary on your schedule",
      items: [
        "The planner works right in the Friends page: tap a day, answer invitations, plan a workout, no window to open.",
        "Tap a workout to see its options (calendar, move, edit). On the day, “Start” is right next to it.",
        "Weekly duel: tap a friend's avatar to challenge them right away. You can cancel until they answer.",
        "Weekly summary: pick the day and time you get it, in the app and by email (menu › Weekly summary)."
      ]
    }
  },
  {
    id: "2026-12-26b",
    fr: {
      title: "14 nouvelles armes, 4 décors et des regards à gagner",
      items: [
        "14 nouvelles armes entre les rangs : une au niveau 20 pour chaque voie de départ, une au niveau 48 pour chaque voie du rang 2. Toutes au Comptoir, dans Armes.",
        "Au menu : Épée du vétéran, Dague du pisteur, Grimoire des runes, Sceptre du pèlerin, Lance-rivets, Pavois du gardien, Hache du carnage, Kriss serpent, Arc sylvestre, Bâton de cristal, Faux d'os, Étoile du matin, Bâton des saisons et Foreuse à vapeur.",
        "4 nouveaux décors dans Fonds : Plateau des rochers, Ruelle maudite, Arène céleste et Place de l'alchimie.",
        "5 regards rares à gagner dans le Coffre des cadeaux. Une fois gagnés, ils t'attendent dans Mon héros › Apparence › Yeux."
      ]
    },
    en: {
      title: "14 new weapons, 4 backgrounds and gazes to win",
      items: [
        "14 new weapons between ranks: one at level 20 for each starting path, one at level 48 for each rank-2 path. All at the Counter, in Weapons.",
        "On the menu: Veteran's sword, Tracker's knife, Rune grimoire, Pilgrim's sceptre, Rivet gun, Guardian's pavise, Carnage axe, Serpent kris, Sylvan bow, Crystal staff, Bone scythe, Morning star, Staff of seasons and Steam drill.",
        "4 new backgrounds in Backgrounds: Rock plateau, Cursed alley, Sky arena and Alchemy square.",
        "5 rare gazes to win in the Gift chest. Once won, they wait for you in My hero › Look › Eyes."
      ]
    }
  },
  {
    id: "2026-12-26a",
    fr: {
      title: "Des charges proposées qui te suivent vraiment",
      items: [
        "Chaque exercice a maintenant une fourchette de reps (par exemple 8 à 12). La charge reste la même tant que tu n'es pas en haut de la fourchette sur la séance, et TrackLift te fait gagner des reps en attendant. Quand c'est fait, la charge monte.",
        "La séance entière est comparée à la précédente : fini le +2,5 kg et +1 rep sur chaque série à chaque fois.",
        "La charge monte du pas de ta salle : TrackLift reprend ta dernière hausse sur l'exercice. Sinon : +2 kg aux haltères, +2,5 kg à la barre et aux poulies, +5 kg aux machines.",
        "Deux séances de suite sous la fourchette : la charge baisse un peu. Après une longue pause, tu reprends au même niveau.",
        "Pendant le repos, une jauge : glisse jusqu'à la rep où ça a commencé à être dur. Facile jusqu'au bout sur toutes les séries ? La charge monte plus tôt.",
        "Quand tu as gagné une charge en plus, TrackLift te demande si ton mouvement était propre. Sinon, il garde la charge pour que tu le soignes d'abord. Pour le dernier exercice, la question arrive juste avant de terminer la séance.",
        "Sous l'exercice, une phrase t'explique pourquoi cette charge et ces reps.",
        "Choisis ta fourchette dans Réglages > Fourchette de reps : recommandée, force, muscle, endurance ou perso."
      ]
    },
    en: {
      title: "Suggested weights that really follow you",
      items: [
        "Every exercise now has a rep range (for example 8 to 12). The weight stays the same until you're at the top of the range over the session, and TrackLift adds reps meanwhile. Once you are, the weight goes up.",
        "The whole session is compared with the last one: no more +2.5 kg and +1 rep on every set every time.",
        "The weight goes up by your gym's step: TrackLift reuses your last increase on that exercise. Otherwise: +2 kg for dumbbells, +2.5 kg for barbells and cables, +5 kg for machines.",
        "Two sessions in a row under the range: the weight goes down a little. After a long break, you start again at the same level.",
        "During rest, a slider: slide to the rep where it got hard. Easy to the end on every set? The weight goes up sooner.",
        "When you've earned more weight, TrackLift asks whether your movement was clean. If not, it keeps the weight so you can clean it up first. For the last exercise, the question comes right before you finish the session.",
        "Under the exercise, a line explains why this weight and these reps.",
        "Pick your range in Settings > Rep range: recommended, strength, muscle, endurance or custom."
      ]
    }
  },
  {
    id: "2026-12-13a",
    shot: { before: "./assets/maj/2026-12-13-auras-avant.webp", after: "./assets/maj/2026-12-13-auras-apres.webp" },
    fr: {
      title: "Des auras refaites de zéro",
      items: [
        "Les auras sont maintenant de vraies flammes, fumées et énergies qui bougent autour de ton héros.",
        "Elles passent derrière lui et devant lui, comme s'il était vraiment dedans, et ton visage reste toujours net.",
        "Elles éclairent le sol à tes pieds, ou l'assombrissent pour les fumées.",
        "Les 13 accessoires du Comptoir ont enfin leur dessin, dans le même style que les armes.",
        "11 nouveaux regards dans Apparence > Yeux : chasseur, dragon, las, stratège, rage, mystique, samouraï, clin d'œil, et 3 inspirés de grands héros d'aventure.",
        "Nouveau dans Apparence : les cicatrices ! 9 au choix (œil balafré, griffures, points de suture, brûlure…), à la couleur de ta peau. Tes potes les voient aussi.",
        "Les cheveux longs (coupe ondulée, coupe du héros aux mèches) passent maintenant derrière les épaulières des armures au lieu de les recouvrir."
      ]
    },
    en: {
      title: "Auras remade from scratch",
      items: [
        "Auras are now real flames, smoke and energy moving around your hero.",
        "They wrap behind and in front of your hero, as if they were really inside, and your face always stays clear.",
        "They light up the ground at your feet, or darken it for the smoky ones.",
        "The 13 accessories at the Counter finally have their own drawing, in the same style as the weapons.",
        "11 new looks in Appearance > Eyes: hunter, dragon, weary, strategist, fury, mystic, samurai, wink, and 3 inspired by great adventure heroes.",
        "New in Appearance: scars! 9 to choose from (slashed eye, claw marks, stitches, burn…), matching your skin tone. Your friends see them too.",
        "Long hair (wavy cut, hero's cut with locks) now falls behind armour shoulder plates instead of covering them."
      ]
    }
  },
  {
    id: "2026-12-12f",
    shot: { before: "./assets/maj/2026-12-12-ambiance-avant.webp", after: "./assets/maj/2026-12-12-ambiance-apres.webp" },
    fr: {
      title: "Ton héros prend vie dans son décor",
      items: [
        "Chaque décor éclaire ton héros et son compagnon : lumière dorée en forêt, rouge sous l'éclipse, bleue la nuit…",
        "Nouveau au Comptoir : les auras ! Flamme, fumée noire, vapeur noire, énergie, foudre, givre ou vent : chacune bouge à sa façon autour de ton héros et passe un peu devant lui.",
        "La plupart de tes compagnons passent au style animé : trait plus net, ombres plus fines. Les autres arrivent bientôt."
      ]
    },
    en: {
      title: "Your hero comes alive in their scenery",
      items: [
        "Each backdrop now lights your hero and companion: golden light in the forest, red under the eclipse, blue at night…",
        "New at the Counter: auras! Flame, black smoke, black vapour, energy, lightning, frost or wind: each one moves its own way around your hero and wraps a little in front of them.",
        "Most of your companions switch to anime style: sharper lines, finer shading. The rest are on their way."
      ]
    }
  },
  {
    id: "2026-12-12e",
    shot: { before: "./assets/maj/2026-12-12-decors-avant.webp", after: "./assets/maj/2026-12-12-decors-apres.webp" },
    fr: {
      title: "De vrais décors pour ton héros",
      items: [
        "12 décors de monde peints au style animé, un par famille de tenues : forêt des ruines, dojo de montagne, citadelle de glace, ville de nuit, station spatiale…",
        "Ils t'attendent dans la boutique du héros, rubrique Fonds, à 350 points spé.",
        "Ton décor s'affiche derrière ton héros, et tes potes le voient aussi sur ta fiche."
      ]
    },
    en: {
      title: "Real scenery for your hero",
      items: [
        "12 world backdrops painted in anime style, one per outfit family: forest of ruins, mountain dojo, ice citadel, night city, space station…",
        "Find them in the hero shop, under Backgrounds, for 350 spec points.",
        "Your backdrop shows behind your hero, and your friends see it on your profile too."
      ]
    }
  },
  {
    id: "2026-12-12d",
    shot: { before: "./assets/maj/2026-12-12-armes-avant.webp", after: "./assets/maj/2026-12-12-armes-apres.webp" },
    fr: {
      title: "Tes armes passent au style animé",
      items: [
        "Les 25 premières armes du jeu sont redessinées : trait fin, métal qui brille, bois et cuir plus détaillés.",
        "Leurs images dans la boutique aussi : tu vois l'arme telle qu'elle sera sur ton héros.",
        "Même forme et mêmes couleurs : ton arme reste la tienne, elle est juste plus belle."
      ]
    },
    en: {
      title: "Your weapons go anime",
      items: [
        "The game's first 25 weapons are redrawn: thin lines, shiny metal, more detailed wood and leather.",
        "Their shop pictures too: you see the weapon exactly as it will look on your hero.",
        "Same shape and same colours: your weapon is still yours, it just looks better."
      ]
    }
  },
  {
    id: "2026-12-12c",
    shot: { before: "./assets/maj/2026-12-12-tenues-avant.webp", after: "./assets/maj/2026-12-12-tenues-apres.webp" },
    fr: {
      title: "Tes tenues passent au style animé",
      items: [
        "Les 52 tenues sont redessinées : trait fin, ombres nettes, plus de détails.",
        "Même forme et mêmes couleurs : ta tenue reste la tienne, elle est juste plus belle.",
        "Ça complète le nouveau style du héros : coupes, yeux, bouches et corps sont déjà passés à l'animé."
      ]
    },
    en: {
      title: "Your outfits go anime",
      items: [
        "All 52 outfits are redrawn: thin lines, sharp shading, more detail.",
        "Same shape and same colours: your outfit is still yours, it just looks better.",
        "This completes your hero's new style: haircuts, eyes, mouths and body already went anime."
      ]
    }
  },
  {
    id: "2026-12-12b",
    shot: { before: "./assets/maj/2026-12-12-avant.webp", after: "./assets/maj/2026-12-12-apres.webp" },
    fr: {
      title: "Ton héros passe au style animé",
      items: [
        "Nouveau style façon affiche d'anime : trait fin et net, ombres plus marquées.",
        "Les 21 coupes, les 13 bouches et les 7 yeux sont redessinés. Tu gardes les tiens : ils sont juste plus beaux.",
        "Le corps est redessiné lui aussi, avec la même silhouette : tes tenues tombent toujours aussi bien."
      ]
    },
    en: {
      title: "Your hero goes anime",
      items: [
        "New anime poster style: thin, clean lines and sharper shading.",
        "All 21 haircuts, 13 mouths and 7 eyes are redrawn. You keep yours: they just look better.",
        "The body is redrawn too, with the same shape: your outfits still fit just right."
      ]
    }
  },
  {
    id: "2026-12-12",
    fr: {
      title: "Nouvelles armes",
      items: [
        "17 armes redessinées : les bâtons, la masse sacrée, la relique sainte, le marteau de l'aube, la tourelle, le canon, l'égide céleste, la faux des âmes, les lames jumelles, la lame d'ombre et les crocs de la nuit.",
        "Le kettlebell de combat se voit enfin : ton héros le tient à la main.",
        "Le casque Berzerk est mieux placé sur la tête."
      ]
    },
    en: {
      title: "New weapons",
      items: [
        "17 weapons redrawn: the staves, the holy mace, the holy relic, the dawn hammer, the turret, the cannon, the celestial aegis, the soul scythe, the twin blades, the shadow blade and the night fangs.",
        "The battle kettlebell finally shows: your hero holds it in hand.",
        "The Berzerk helmet sits better on the head."
      ]
    }
  },
  {
    id: "2026-12-09",
    fr: {
      title: "Les compagnons arrivent",
      items: [
        "Les compagnons : 15 petits amis qui bougent à côté de ton héros (Mon héros › Apparence › Compagnon). À gagner dans le coffre.",
        "21 nouvelles tenues et 5 armes dans le coffre.",
        "5 nouvelles coupes dans Mon héros › Apparence, dans la couleur de ton choix.",
        "Armure du Paladin sacré, Armure de la Rage et Armure d'azur réparées : plus de morceaux transparents."
      ]
    },
    en: {
      title: "Companions are here",
      items: [
        "Companions: 15 little friends moving by your hero's side (My hero › Look › Companion). Win them in the chest.",
        "21 new outfits and 5 weapons in the chest.",
        "5 new haircuts in My hero › Look, in the colour of your choice.",
        "Holy Paladin, Rage and Azure armours fixed: no more see-through pieces."
      ]
    }
  },
  {
    id: "2026-12-02h",
    fr: {
      title: "Encore des skins",
      items: [
        "Dans le coffre : Armure de l'Abîme, Grande épée de l'Abîme, Armure du Paladin sacré et Armure de la Rage (mythique).",
        "Nouvel équipement pour la voie du Chasseur : l'Armure d'azur, dès le niveau 55.",
        "La Tenue du Porteur de Clé et le Casque du Spartan ont un dessin plus propre."
      ]
    },
    en: {
      title: "More skins",
      items: [
        "In the chest: Abyss armour, Abyss greatsword, Holy paladin armour and Armour of Rage (mythic).",
        "New gear for the Hunter path: the Azure armour, from level 55.",
        "The Keybearer outfit and the Spartan helmet have a cleaner drawing."
      ]
    }
  },
  {
    id: "2026-12-02g",
    fr: {
      title: "Clé de lumière",
      items: [
        "Nouveau skin d'arme dans le coffre : la Clé de lumière, portée dans le dos.",
        "La coupe en pointes et l'Armure du Spartan ont un dessin plus propre."
      ]
    },
    en: {
      title: "Key of light",
      items: [
        "New weapon skin in the chest: the Key of light, worn on the back.",
        "The spiky haircut and the Spartan armour have a cleaner drawing."
      ]
    }
  },
  {
    id: "2026-12-02f",
    fr: {
      title: "Seconde main et nouveaux skins",
      items: [
        "Nouveaux skins dans le coffre : Armure du Spartan, Casque du Spartan et Tenue du Porteur de Clé. Une nouvelle coupe en pointes est dans Mon héros › Apparence, dans la couleur de ton choix.",
        "Nouvel emplacement « Seconde main » dans Mon héros : porte un bouclier en plus de ton arme, par exemple l'Épée de légende avec le Bouclier du Royaume.",
        "Les boucliers d'équipement (Grand bouclier, Égide céleste, Rempart de l'aurore) peuvent aussi aller en seconde main, avec leurs bonus."
      ]
    },
    en: {
      title: "Off-hand and new skins",
      items: [
        "New skins in the chest: Spartan armour, Spartan helmet and Keybearer outfit. A new spiky haircut is in My hero › Look, in the colour of your choice.",
        "New “Off-hand” slot in My hero: wear a shield on top of your weapon, for example the Legend sword with the Kingdom shield.",
        "Gear shields (Tower shield, Celestial aegis, Dawn bulwark) can also go in the off-hand, with their bonuses."
      ]
    }
  },
  {
    id: "2026-12-02e",
    fr: {
      title: "La Forge",
      items: [
        "La Forge, dans le Coffre des cadeaux : fonds 3 skins de même rareté (épiques ou légendaires) et reçois un skin de la rareté au-dessus que tu n'as pas encore.",
        "L'Épée de légende a un nouveau dessin, et le Bouclier du Royaume devient un skin à part, à gagner dans le coffre. Si tu avais l'épée, le bouclier t'est offert.",
        "Les skins Bâton, Épée, Grimoire, Sceptre, Clé à molette, Dague et Bouclier quittent la boutique : ce sont des armes, elles sont dans Armes.",
        "La Tenue de la Confrérie ne se gagne plus dans le coffre. Si tu l'as, tu la gardes.",
        "Quand tu cherches un exercice (en séance, en créant ton programme, en corrigeant une séance), sa miniature s'affiche à côté."
      ]
    },
    en: {
      title: "The Forge",
      items: [
        "The Forge, in the Gift chest: melt 3 skins of the same rarity (epic or legendary) and get a skin of the rarity above that you don't have yet.",
        "The Legend sword has a new drawing, and the Kingdom shield becomes its own skin, to win in the chest. If you had the sword, the shield is yours.",
        "The Staff, Sword, Spellbook, Sceptre, Wrench, Dagger and Shield skins leave the shop: they are weapons, found in Weapons.",
        "The Brotherhood attire can no longer be won in the chest. If you have it, you keep it.",
        "When you search for an exercise (during a workout, building your program, fixing a workout), its thumbnail shows next to it."
      ]
    }
  },
  {
    id: "2026-12-02d",
    fr: {
      title: "Le Coffre des cadeaux",
      items: [
        "La roue devient un coffre : ouvre-le, les lots défilent et s'arrêtent sur ton gain. Les tours que tu avais deviennent des coffres.",
        "6 nouveaux skins dans le coffre : Manteau du Roi déchu, Lame du Roi déchu, Combinaison du physicien, Tenue de l'Aigle blanc, Capuche de l'Aigle blanc et Armure du Loup blanc. Les skins de la roue y sont toujours.",
        "Une nouvelle coupe aux cheveux longs attachés, dans Mon héros, onglet Apparence : elle va avec l'Armure du Loup blanc, dans la couleur de ton choix."
      ]
    },
    en: {
      title: "The Gift chest",
      items: [
        "The wheel becomes a chest: open it, the prizes scroll by and stop on your win. Your spins become chests.",
        "6 new skins in the chest: Fallen King's coat, Fallen King's blade, Physicist's suit, White Eagle attire, White Eagle hood and White Wolf armour. The wheel's skins are still in it.",
        "A new long tied-back haircut in My hero, Look tab: it goes with the White Wolf armour, in the colour of your choice."
      ]
    }
  },
  {
    id: "2026-12-02c",
    fr: {
      title: "Mon plan et la Boutique",
      items: [
        "Dans la barre du bas, « Plan » regroupe tes programmes, tes exercices et ta nutrition, en trois onglets.",
        "Un seul bouton « Créer » dans Mon plan : programme guidé ou vide, séance, exercice, programme nutrition, ou import depuis Notion et Excel.",
        "Tes séances précédentes sont maintenant en bas de Mon plan.",
        "La Boutique prend la place de Nutrition dans la barre du bas.",
        "6 nouvelles coupes de cheveux dans Mon héros, onglet Apparence.",
        "Le menu tient en 5 thèmes : Moi, Suivi, Programmes, Mes données et Réglages. Touche un thème pour voir ses options."
      ]
    },
    en: {
      title: "My plan and the Shop",
      items: [
        "In the bottom bar, “Plan” gathers your programs, exercises and nutrition in three tabs.",
        "One “Create” button in My plan: guided or empty program, workout, exercise, nutrition plan, or import from Notion and Excel.",
        "Your previous workouts are now at the bottom of My plan.",
        "The Shop takes the place of Nutrition in the bottom bar.",
        "6 new haircuts in My hero, Look tab.",
        "The menu fits in 5 themes: Me, Tracking, Programs, My data and Settings. Tap a theme to see its options."
      ]
    }
  },
  {
    id: "2026-12-02b",
    fr: {
      title: "Plus simple à utiliser",
      items: [
        "La barre du bas change : Accueil, Séances (programmes et exercices), Progrès, Potes et Nutrition.",
        "L'accueil est plus court : ta pesée, tes kcal et ta nuit tiennent dans une carte. Touche une case pour la remplir.",
        "Une seule carte « À faire » regroupe ce qui t'attend : case de l'Avent, quête à récupérer, invitation, nouvelle classe…",
        "La séance prévue aujourd'hui dans ton planning s'affiche en haut, prête à démarrer.",
        "En séance : le poids et les disques remontent, « Passer » s'éloigne de « Série validée ». Garde le doigt sur + ou − pour aller plus vite, et le pas suit le matériel (haltères 2 kg, machine 5 kg).",
        "Fin du repos : le téléphone vibre (sur Android) et « Série validée » s'allume.",
        "Le geste retour ferme la fenêtre ouverte au lieu de quitter l'appli.",
        "Le menu est rangé par thèmes, et les textes sont un peu plus grands."
      ]
    },
    en: {
      title: "Easier to use",
      items: [
        "The bottom bar changes: Home, Workouts (programs and exercises), Progress, Friends and Nutrition.",
        "The home screen is shorter: your weigh-in, calories and night fit in one card. Tap a box to fill it in.",
        "One “To do” card gathers what is waiting for you: Advent box, quest to collect, invitation, new class…",
        "The workout planned today in your planner shows at the top, ready to start.",
        "During a workout: the weight and plates move up, “Skip” moves away from “Set done”. Hold + or − to go faster, and the step follows the equipment (dumbbells 2 kg, machine 5 kg).",
        "End of rest: the phone vibrates (on Android) and “Set done” lights up.",
        "The back gesture closes the open window instead of leaving the app.",
        "The menu is sorted by theme, and the text is a little bigger."
      ]
    }
  },
  {
    id: "2026-12-02",
    fr: {
      title: "Plein de nouveautés pour décembre",
      items: [
        "Planning (menu) : prévois tes séances avec l'heure et le lieu, et invite tes potes. Ils répondent « J'y vais », « Peut-être » ou « Non », ou proposent une autre heure. +15 points spé pour chaque pote qui vient. Il remplace les séances de groupe.",
        "Duel de la semaine (Potes) : un contre un, chacun comparé à lui-même. Gagner rapporte 30 points spé.",
        "Sommeil : note ta nuit sur la carte de pesée, ou laisse Santé la remplir. Tes 14 dernières nuits sont dans Progression.",
        "À la salle maintenant : si tu l'allumes dans tes réglages Potes, un point vert près de ton pseudo pendant ta séance.",
        "Calendrier de l'Avent : une case par jour jusqu'au 24, à ouvrir après ta pesée ou ta séance. Points spé, tours de roue, et un gros lot le 24.",
        "Quêtes de la semaine : trois missions, +20 points spé chacune, et +20 si tu fais les trois.",
        "Trophées (menu) : tes anciennes séances comptent. Ils te donnent des titres à porter sous ton héros.",
        "Jokers de série : un joker tous les 10 jours d'affilée. Si tu oublies une pesée, il sauve ta série tout seul.",
        "En séance : les disques à mettre de chaque côté de la barre, une note par exercice, et l'écran reste allumé.",
        "Progression : tes objectifs avec une date, tes mensurations et tes séries par muscle.",
        "Repas favoris : « petit-déj, 600 kcal » s'ajoute à ta journée en un appui.",
        "Partage ta séance en image, pour Insta ou WhatsApp. Et à partir du 20 décembre, découvre ton année 2026."
      ]
    },
    en: {
      title: "Lots of new things for December",
      items: [
        "Planner (menu): plan your workouts with time and place, and invite your friends. They answer “I'm in”, “Maybe” or “No”, or suggest another time. +15 spec points for each friend who comes. It replaces group workouts.",
        "Weekly duel (Friends): one against one, each compared to themselves. Winning gives 30 spec points.",
        "Sleep: log your night on the weigh-in card, or let Health fill it in. Your last 14 nights are in Progress.",
        "At the gym now: switch it on in your Friends settings for a green dot next to your name during your workout.",
        "Advent calendar: one box a day until the 24th, to open after your weigh-in or workout. Spec points, wheel spins, and a big prize on the 24th.",
        "Weekly quests: three missions, +20 spec points each, and +20 more if you do all three.",
        "Trophies (menu): your past workouts count. They give you titles to wear under your hero.",
        "Streak jokers: one joker every 10 days in a row. If you miss a weigh-in, it saves your streak on its own.",
        "During a workout: the plates to load on each side of the bar, a note for each exercise, and the screen stays on.",
        "Progress: your goals with a date, your body measurements and your sets per muscle.",
        "Favourite meals: “breakfast, 600 kcal” is added to your day in one tap.",
        "Share your workout as a picture, for Instagram or WhatsApp. And from 20 December, discover your 2026."
      ]
    }
  },
  {
    id: "2026-12-01",
    fr: {
      title: "Plus rien ne se perd",
      items: [
        "Corrigé : en rouvrant l'appli, une vieille copie restée dans un appareil pouvait remplacer tout ton compte (programmes, séances, héros). Elle est maintenant jetée, et ce que ton appareil a gardé revient tout seul.",
        "Deux appareils peuvent modifier le même programme : les séances ajoutées de chaque côté sont gardées.",
        "Nouveau : Mes sauvegardes (menu). Une copie par jour pendant une semaine, que tu peux récupérer en un bouton.",
        "Nouveau : Santé et applis (menu). Tes pas et tes kcal mangées se remplissent tout seuls sur la carte d'accueil.",
        "Sur iPhone : un raccourci lit Santé, où Yazio range tes kcal. Crée ton code et suis les 5 étapes.",
        "Sur l'appli Android : TrackLift lit Santé Connect, en un bouton.",
        "Les kcal que tu tapes toi-même ne sont jamais remplacées, et personne d'autre ne voit ces chiffres."
      ]
    },
    en: {
      title: "Nothing gets lost",
      items: [
        "Fixed: when reopening the app, an old copy left on a device could replace your whole account (programs, workouts, hero). It is now thrown away, and what your device kept comes back on its own.",
        "Two devices can edit the same program: sessions added on each side are kept.",
        "New: My backups (menu). One copy a day for a week, that you can restore with one button.",
        "New: Health and apps (menu). Your steps and calories eaten fill in on their own on the home card.",
        "On iPhone: a shortcut reads Health, where Yazio stores your calories. Create your code and follow the 5 steps.",
        "On the Android app: TrackLift reads Health Connect, in one tap.",
        "Calories you type yourself are never replaced, and nobody else sees these numbers."
      ]
    }
  },
  {
    id: "2026-11-30",
    fr: {
      title: "Tes données, mieux gardées",
      items: [
        "Corrigé : ton héros pouvait revenir au personnage par défaut, et une séance ou un achat disparaître, quand l'appli restait ouverte sur un autre appareil. Si tu as été touché, ce que ton téléphone avait gardé (stats, classe, séances, achats) et l'apparence de ton profil Potes reviennent tout seuls.",
        "Corrigé : si l'appli restait ouverte en arrière-plan, elle affichait encore « Pesée faite aujourd'hui » le lendemain, et ta série se cassait sans prévenir. La carte repasse maintenant au bon jour.",
        "Sans réseau, ce que tu fais est gardé sur ton téléphone et part tout seul au retour de la connexion.",
        "Une appli jamais refermée prend la nouvelle version toute seule, au premier retour de la journée."
      ]
    },
    en: {
      title: "Your data, better kept",
      items: [
        "Fixed: your hero could go back to the default character, and a workout or a purchase could vanish, when the app stayed open on another device. If you were hit, what your phone had kept (stats, class, workouts, purchases) and your Friends profile look come back on their own.",
        "Fixed: when the app stayed open in the background, it still said “Weighed in today” the next day, and your streak broke without warning. The card now moves to the right day.",
        "With no network, what you do is kept on your phone and sent on its own once you are back online.",
        "An app that is never closed now gets the new version on its own, the first time you come back each day."
      ]
    }
  },
  {
    id: "2026-11-28",
    fr: {
      title: "On s'entraîne ensemble",
      items: [
        "Nouveau : les séances de groupe (Potes). Choisis un jour et tes potes : chaque pote qui fait aussi sa séance ce jour-là te rapporte +15 points spé (jusqu'à +45).",
        "Nouveau : vois le héros de tes potes en entier, avec son niveau et sa classe. Pour montrer le tien, allume « Ton héros » dans les réglages Potes.",
        "Progression : le graphique du poids montre aussi la moyenne par semaine ou par mois.",
        "Corrigé : les points spé s'accumulent de nouveau pour ceux qui étaient bloqués à 0 après le correctif de la roue."
      ]
    },
    en: {
      title: "Training together",
      items: [
        "New: group workouts (Friends). Pick a day and your friends: each friend who also works out that day gives you +15 spec points (up to +45).",
        "New: see your friends' whole hero, with level and class. To show yours, switch on « Your hero » in the Friends settings.",
        "Progress: the body weight chart can also show the average per week or per month.",
        "Fixed: spec points add up again for those stuck at 0 after the wheel fix."
      ]
    }
  },
  {
    id: "2026-11-22c", from: new Date(2026, 10, 22, 0, 0, 0).getTime(),
    fr: {
      title: "Saison 2 !",
      items: [
        "Corrigé : un costume déjà à toi ne rapporte plus de gros bonus. La roue te rend seulement le prix du tour (70 points spé) s'il était acheté, sans expérience. Les doublons d'avant sont recomptés pareil.",
        "Nouvelle boutique : une liste claire, et touche un objet pour l'essayer tout de suite sur ton personnage (« Voir la fiche » pour son histoire et ses bonus).",
        "Nouveau lot dans la roue : l'Épée de légende et le Bouclier du Royaume (légendaire). La boutique montre aussi toutes les armes, même celles des autres classes.",
        "Nouvelle Roue des cadeaux : la Tunique du Héros des Bois, la Tunique du Héros du Temps et la Tenue de la Confrérie sont à gagner.",
        "Nouveau : un emplacement Tête dans Mon héros › Apparence, pour les capuches, casques et chapeaux.",
        "8 tenues d'équipement ont enfin leur propre dessin : Habit sacré, Tenue de l'archimage, Combinaison mécha, Armure de plates, Kimono de combat, Manteau du rôdeur, Armure du titan et Armure de légende.",
        "7 armes ont aussi leur propre dessin : Hache à deux mains, Fendeuse de titans, Brise-montagnes, Lame des Titans, Barre olympique, Arc long et Arc du faucon.",
        "Les costumes de la saison 1 restent à ceux qui les ont gagnés. Les tours non joués servent pour la saison 2."
      ]
    },
    en: {
      title: "Season 2!",
      items: [
        "Fixed: a costume you already own no longer gives a big bonus. The wheel only gives back the spin price (70 spec points) if you bought it, with no experience. Older duplicates are recounted the same way.",
        "New shop: a clear list, tap an item to try it on your character right away (« See details » for its story and bonuses).",
        "New wheel prize: the Legend sword and Kingdom shield (legendary). The shop now also shows every weapon, even other classes' ones.",
        "New Gift wheel: win the Woodland Hero tunic, the Hero of Time tunic and the Brotherhood attire.",
        "New: a Head slot in My hero › Look, for hoods, helmets and hats.",
        "8 equipment outfits finally have their own drawing: Holy vestment, Archmage attire, Mecha suit, Plate armour, Fighting gi, Prowler's coat, Titan armour and Armour of legend.",
        "7 weapons also have their own drawing: Greataxe, Titan cleaver, Mountain breaker, Titans' blade, Olympic bar, Longbow and Hawk bow.",
        "Season 1 costumes stay with those who won them. Unplayed spins carry over to season 2."
      ]
    }
  },
  {
    id: "2026-11-19",
    fr: {
      title: "Vos retours, corrigés",
      items: [
        "Les charges proposées suivent la séance : un même exercice en Push et en Upper garde chacun ses poids.",
        "Le minuteur de repos continue de tourner même si tu changes de page ou quittes l'appli. Le bandeau « Séance en cours » l'affiche aussi.",
        "Pesées plus sûres : si l'envoi est coupé (appli fermée trop vite), ta pesée est gardée sur le téléphone et repart à la prochaine ouverture. Ta flamme ne se casse plus pour rien.",
        "Dernière chance pour la Roue des cadeaux : elle part dimanche 22 novembre à minuit. Une nouvelle collection arrive bientôt !",
        "30 nouveaux objets pour ton héros : kettlebell, barre olympique, armes de rang 4 et armes mythiques du niveau 90, armures, ceinture, chrono, plume de phénix…"
      ]
    },
    en: {
      title: "Your feedback, fixed",
      items: [
        "Suggested weights follow the workout: the same exercise in Push and Upper keeps its own weights.",
        "The rest timer keeps running even if you switch pages or leave the app. The “Workout in progress” banner shows it too.",
        "Safer weigh-ins: if sending is cut off (app closed too fast), your weigh-in is kept on the phone and sent the next time you open the app. Your streak no longer breaks for nothing.",
        "Last chance for the Gift wheel: it leaves on Sunday 22 November at midnight. A new collection is coming soon!",
        "30 new items for your hero: kettlebell, Olympic bar, rank 4 weapons and level 90 mythic weapons, armour, lifting belt, stopwatch, phoenix feather…"
      ]
    }
  },
  {
    id: "2026-11-15",
    fr: {
      title: "Séances plus souples",
      items: [
        "Ajoute un exercice en pleine séance (Vue d'ensemble › Ajouter un exercice).",
        "Change d'exercice pour n'importe lequel, pas seulement un similaire : cherche-le par son nom.",
        "Enchaîne deux exercices (superset) : une série de l'un, une série de l'autre, le repos après le second.",
        "Séance passée : ajoute un exercice oublié en plus des séries (Modifier la séance).",
        "Tes changements du jour ne modifient plus le programme : la fois suivante, l'appli te propose de les reprendre.",
        "Corrigé : quitter une séance en cours (profil, autre onglet) ne la fait plus disparaître. Un bandeau permet d'y revenir.",
        "Nouveau : la Boîte à idées dans le menu du profil. Dis-nous ce qui manque !"
      ]
    },
    en: {
      title: "More flexible workouts",
      items: [
        "Add an exercise in the middle of a workout (Overview › Add an exercise).",
        "Swap to any exercise, not only a similar one: search it by name.",
        "Chain two exercises (superset): one set of each, rest after the second.",
        "Past workout: add a forgotten exercise, not just sets (Edit this workout).",
        "Today's changes no longer modify your program: next time, the app offers to keep them.",
        "Fixed: leaving a running workout (profile, another tab) no longer makes it disappear. A banner brings you back.",
        "New: the Idea box in the profile menu. Tell us what's missing!"
      ]
    }
  }
];

const SEEN_KEY = "tl-patch-seen";
const TEXT = { fr: { kicker: "Mise à jour", ok: "C'est noté", close: "Fermer", before: "Avant", after: "Après" }, en: { kicker: "Update", ok: "Got it", close: "Close", before: "Before", after: "After" } };

/** À l'ouverture : montre la dernière mise à jour si elle n'a pas encore été vue sur ce téléphone */
export function maybeShowPatchNotes({ firstVisit = false } = {}) {
  const latest = PATCHES.find(p => !p.from || Date.now() >= p.from);
  if (!latest) return false;
  let seen = null;
  try { seen = localStorage.getItem(SEEN_KEY); } catch { /* stockage indisponible */ }
  if (seen === latest.id) return false;
  const remember = () => { try { localStorage.setItem(SEEN_KEY, latest.id); } catch { /* rien */ } };
  // un nouveau compte n'a rien à « découvrir » : on note la version sans rien montrer
  if (firstVisit) { remember(); return false; }
  const L = i18n.getLanguage() === "en" ? "en" : "fr";
  const t = TEXT[L];
  const note = latest[L];
  const { sheet, close } = openSheet({ small: true, onClose: remember });
  sheet.classList.add("pn");
  sheet.innerHTML = `
    <div class="tl-sheet-inner pn-card${reducedMotion() ? "" : " is-pop"}">
      <div class="tl-sheet-head">
        <div><p class="tl-sheet-step">${esc(t.kicker)}</p><h2 id="tl-sheet-title" class="tl-sheet-title" tabindex="-1">${esc(note.title)}</h2></div>
        <button type="button" class="icon-btn" data-sheet-close aria-label="${esc(t.close)}">✕</button>
      </div>
      ${latest.shot ? `<div class="pn-shot">${["before", "after"].map(k => `<figure><img src="${esc(latest.shot[k])}" alt="${esc(t[k])}" width="416" height="711"><figcaption>${esc(t[k])}</figcaption></figure>`).join("")}</div>` : ""}
      <ul class="pn-list">${note.items.map(item => `<li>${esc(item)}</li>`).join("")}</ul>
      <button type="button" class="btn btn-primary btn-block" data-pn-ok>${esc(t.ok)}</button>
    </div>`;
  sheet.querySelector("#tl-sheet-title")?.focus();
  sheet.querySelector("[data-pn-ok]").addEventListener("click", () => close());
  return true;
}
