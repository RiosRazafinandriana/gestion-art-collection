# Charte graphique Médusa — v0

## 1. Statut et périmètre

Cette charte formalise l’identité visuelle déjà établie dans le frontend Médusa. Elle constitue la référence v0 pour les futures interfaces publiques, les parcours d’accès, les formulaires d’authentification et la première interface métier Admin Clients.

Elle fixe :

- le territoire visuel de la marque ;
- la palette principale ;
- les familles typographiques et leurs rôles ;
- le style iconographique ;
- le traitement des images, cadres, cartes, champs et actions principales ;
- les principes de composition, de mouvement et d’adaptation responsive déjà éprouvés ;
- les premières conventions de shell applicatif, de navigation, de filtrage et de présentation des données pour l’administration.

Les conventions métier définies dans cette version s’appliquent à l’écran Admin Clients décrit en section 14. Les composants métier qui n’y sont pas représentés restent hors périmètre et ne doivent pas être extrapolés sans validation.

## 2. Territoire de marque

L’univers Médusa est **sombre, précieux, mystérieux et intemporel**. Il associe une esthétique mythologique à des codes de luxe contemporains.

Les principes directeurs sont les suivants :

- une dominante noire ou brun-noir, jamais froide ni clinique ;
- l’or comme couleur de marque, d’accent et d’action ;
- l’ivoire pour les textes principaux, à la place du blanc pur ;
- des compositions aérées et centrées autour d’un élément fort ;
- des détails Art déco : filets fins, symétrie, losanges, doubles cadres et angles coupés ;
- une iconographie linéaire et légère ;
- une photographie cinématographique, sombre, contrastée et chaleureuse ;
- une expression visuelle maîtrisée : l’ornement souligne la hiérarchie sans devenir décoratif partout.

L’interface doit évoquer l’exclusivité et la confiance. Elle évite les couleurs vives, les surfaces blanches dominantes, les formes ludiques et les effets technologiques froids.

## 3. Palette

### 3.1 Couleurs fondamentales

| Rôle | Valeur | Usage |
| --- | --- | --- |
| Noir profond | `#060504` | Fond racine et profondeur générale |
| Noir chaud | `#070604` | Fond principal des pages et surfaces sombres |
| Or Médusa | `#BD8129` | Bordures, ornements et accents structurels |
| Or lumineux | `#DAA34F` | Mise en valeur, icônes, sous-titres et focus |
| Ivoire | `#EEE4D5` | Texte principal et titres |
| Beige atténué | `#B7AC9F` | Texte secondaire et informations discrètes |

### 3.2 Bouton principal

Le bouton principal utilise :

- une bordure bronze `#B3731C` ;
- un dégradé vertical de `#9B621D` vers `#603A12` ;
- un texte ivoire ;
- une ombre sombre et une fine lumière intérieure ;
- des angles droits, en cohérence avec les cadres architecturés.

### 3.3 Règles d’usage

- L’or est réservé à la marque, aux actions importantes, aux icônes et aux repères de hiérarchie.
- L’ivoire porte les informations essentielles ; le beige atténué porte les informations secondaires.
- Les grandes surfaces restent noires ou brun-noir.
- Les bordures et ornements peuvent employer des versions transparentes des ors de référence.
- Le blanc pur ne doit pas remplacer l’ivoire dans les interfaces de marque.
- Les nombreuses nuances intermédiaires actuellement utilisées pour les dégradés et les ombres sont des ajustements de rendu, pas de nouvelles couleurs de référence.

### 3.4 Couleurs sémantiques de l’administration

L’interface Admin Clients introduit une palette sémantique limitée :

| Rôle | Valeur | Usage |
| --- | --- | --- |
| Succès | `#66B873` | Texte et icône de validation |
| Bordure de succès | `rgba(61, 146, 75, 0.72)` | Contour des actions de validation |
| Danger | `#EF4138` | Texte et icône de refus ou d’action destructive |
| Bordure de danger | `rgba(214, 42, 34, 0.78)` | Contour des actions de refus |
| Information et accent fonctionnel | `#D69A2B` | Information, détail, sélection et repère actif |
| Accent fonctionnel atténué | `#B98029` | Texte ou contour secondaire de l’administration |
| Surface d’information | `rgba(142, 91, 24, 0.22)` | Fond discret d’une icône ou d’un repère informatif |
| Séparateur métier | `rgba(184, 124, 37, 0.22)` | Lignes de tableaux et délimitations de surfaces |

Ces couleurs restent ponctuelles. Le vert est réservé à la validation, le rouge au refus ou au destructif, et l’or aux informations, détails et états actifs. Elles ne doivent jamais être le seul moyen de transmettre un état : une icône, un libellé ou un autre indicateur visuel explicite les accompagne toujours. Les grandes surfaces colorées restent exclues.

## 4. Typographie

### 4.1 Familles

Deux familles composent l’identité typographique :

- **Cormorant Garamond** : titres, accroches, sous-titres éditoriaux et libellés des actions principales ;
- **Manrope** : texte courant, navigation, formulaires, labels, messages et informations fonctionnelles.

Les graisses disponibles dans la v0 sont :

- Cormorant Garamond : `400`, `500`, `600` ;
- Manrope : `300`, `400`, `500`.

La graisse `500` est la référence pour les titres et les actions. Les graisses fortes et le gras massif sont à éviter : la hiérarchie repose d’abord sur la taille, la famille, la couleur et l’espace.

### 4.2 Hiérarchie de référence

| Usage | Police | Taille de référence | Caractéristiques |
| --- | --- | --- | --- |
| Titre principal | Cormorant Garamond 500 | `47–62 px` sur grand écran, `43 px` sur mobile | Interligne serré, ivoire |
| Titre de carte | Cormorant Garamond 500 | `28 px` | Interligne proche de `1.08` |
| Titre de formulaire | Cormorant Garamond 500 | `22 px` | Centré, or lumineux |
| Accroche | Cormorant Garamond 500 | `19–22 px` | Or lumineux |
| Action principale | Cormorant Garamond 500 | `19–22 px` | Ivoire |
| Texte fonctionnel | Manrope 400 | `12–13 px` dans les écrans actuels | Ivoire ou beige |
| Information secondaire | Manrope 400 | `10–12 px` dans les écrans actuels | Beige atténué |

Les tailles de `10–12 px` décrivent les écrans v0 existants. Leur emploi dans de nouveaux écrans doit rester limité aux mentions secondaires et être validé en matière de lisibilité.

### 4.3 Règles typographiques

- Cormorant Garamond ne doit pas être utilisée pour de longs paragraphes ou des données métier.
- Manrope reste la police de lecture et d’interaction.
- Les titres utilisent une casse naturelle ; les capitales intégrales ne font pas partie du langage v0.
- Les textes sont concis et disposent d’un espace suffisant autour d’eux.
- Une police supplémentaire ne doit pas être introduite sans évolution explicite de la charte.

## 5. Logo

Le logo de référence est [`public/medusa-logo.png`](../public/medusa-logo.png). Il associe l’emblème de Médusa au nom de la marque dans un rendu doré.

Règles d’usage :

- conserver strictement les proportions du fichier source ;
- utiliser le logo sur un fond sombre offrant un contraste suffisant ;
- ne pas recolorer, déformer, incliner ou recomposer le logo ;
- ne pas séparer l’emblème du nom dans la v0 ;
- conserver son rendu net et éviter les effets additionnels, hors ombre portée sombre et discrète déjà utilisée ;
- fournir le texte alternatif `Médusa` lorsqu’il est présenté comme une image informative.

Dans le shell d’administration, le logo officiel reste inchangé. Le libellé de contexte « Admin » est un élément textuel séparé, placé à proximité ou sous le logo ; il ne doit être ni intégré au fichier image, ni présenté comme une variante recomposée du logo. Sa fonction est d’indiquer l’espace courant, pas de modifier la marque.

Les largeurs observées dans les écrans de référence se situent entre `285 px` et `330 px`. La zone de protection, la taille minimale officielle et les variantes monochromes ne sont pas encore définies.

## 6. Photographie et arrière-plans

L’image de référence de la v0 est [`public/medusa-salon-guardian-v5.png`](../public/medusa-salon-guardian-v5.png).

Le traitement photographique attendu associe :

- une palette noire, bronze et dorée ;
- une lumière directionnelle et contenue ;
- un contraste marqué ;
- un sujet mythologique ou statutaire ;
- un décor intérieur haut de gamme ;
- une zone visuellement calme destinée à accueillir l’interface.

Sur les pages immersives, l’image occupe tout l’écran avec un recadrage de type `cover`. Un voile noir doit garantir la lisibilité du contenu, avec une intensité renforcée lorsque l’écran se rétrécit.

Le point focal de l’image ne doit pas être masqué par le panneau principal. Les autres images présentes dans `public/` ne constituent pas, à ce stade, des variantes officiellement affectées à un usage.

## 7. Formes et ornements

### 7.1 Cadres

Le cadre Médusa est composé de filets dorés fins, d’un double contour, d’angles coupés et de détails symétriques. Le composant de référence est [`DecorativeFrame`](../src/components/DecorativeFrame.tsx).

Deux traitements sont admis :

- **cadre standard** pour les cartes de choix et contenus de même niveau ;
- **cadre couronné** pour un panneau principal ou un formulaire mis en avant.

Les cadres décoratifs sont réservés aux conteneurs structurants. Ils ne doivent pas entourer chaque élément d’une interface.

### 7.2 Séparateur

Le séparateur de référence est un filet doré en dégradé, interrompu par un double losange central. Il marque la transition entre l’introduction d’une page et son contenu principal. Il reste purement décoratif et ne remplace pas une séparation fonctionnelle nécessaire à la compréhension.

### 7.3 Angles et rayons

- Les cartes principales des parcours publics utilisent des angles coupés de `7–9 px`.
- Les panneaux métier de l’administration utilisent un rayon de `6 px`.
- Les champs et contrôles compacts utilisent un rayon discret de `5 px`.
- Les actions compactes et contrôles de pagination utilisent un rayon de `4 px`.
- Les badges compteurs utilisent un rayon de `7 px`.
- Les boutons principaux restent rectangulaires.
- Le cercle est réservé aux icônes emblématiques, au bouton de retour et aux avatars d’initiales.
- Les grands rayons arrondis et les formes en pilule ne font pas partie de la v0.

### 7.4 Ombres

Les ombres sont profondes, diffuses et noires. Elles servent à détacher les panneaux du décor photographique. Elles ne doivent pas produire un effet lumineux ou coloré autour de l’ensemble de l’interface.

## 8. Iconographie

La bibliothèque de référence est **Lucide**.

Règles :

- employer des icônes en contour, sans remplissage ;
- conserver un trait fin, généralement compris entre `1.25` et `1.4` ;
- utiliser l’or lumineux pour les icônes de marque ou de confiance ;
- utiliser des tailles proches de `19–23 px` dans les contrôles ;
- réserver les tailles proches de `38–39 px` aux icônes mises en avant ;
- ne pas mélanger plusieurs familles d’icônes dans un même parcours ;
- accompagner d’un libellé toute icône dont le sens n’est pas évident ;
- masquer aux technologies d’assistance les icônes strictement décoratives.

## 9. Composition des pages publiques

La composition de référence suit cet ordre :

1. logo ;
2. titre principal ;
3. accroche dorée ;
4. séparateur ornemental ;
5. carte ou panneau principal ;
6. message de confiance ou de sécurité.

Sur grand écran, le contenu peut être décentré pour préserver le sujet de la photographie. Sous `1100 px`, il est recentré et le voile de fond est renforcé. Sous `700 px` :

- les cartes passent de deux colonnes à une colonne ;
- les champs d’inscription passent de deux colonnes à une colonne ;
- les contrôles périphériques deviennent plus compacts ;
- le contenu défile verticalement si nécessaire ;
- les marges latérales minimales sont conservées.

La largeur minimale prise en charge est `320 px`. Les écrans de faible hauteur doivent rester entièrement accessibles, quitte à réduire la densité verticale.

## 10. Composants visuels de référence

| Composant | Rôle visuel |
| --- | --- |
| [`PageShell`](../src/components/PageShell.tsx) | Fond immersif, voile, zone de contenu et contrôles périphériques |
| [`Brand`](../src/components/Brand.tsx) | Présentation du logo |
| [`OrnamentRule`](../src/components/OrnamentRule.tsx) | Séparation décorative entre introduction et contenu |
| [`DecorativeFrame`](../src/components/DecorativeFrame.tsx) | Signature Art déco des panneaux structurants |
| [`PortalCard`](../src/components/PortalCard.tsx) | Carte de choix avec icône, description et action |
| [`SecurityNote`](../src/components/SecurityNote.tsx) | Message discret de confiance ou de confidentialité |

### 10.1 Champs

Les champs v0 utilisent une surface noire translucide, une bordure dorée fine, un rayon de `5 px`, une icône linéaire dorée et un texte ivoire. Au focus, la bordure devient plus lumineuse et un halo doré discret apparaît.

Le label reste visible au-dessus du champ. Le placeholder ne remplace jamais le label.

### 10.2 Actions

- **Action principale** : bouton pleine largeur, dégradé bronze, bordure dorée, libellé en Cormorant Garamond et flèche alignée à droite.
- **Action secondaire textuelle** : texte or lumineux, éventuellement souligné, sans surface dominante.
- **Retour** : icône flèche dans un cercle doré, accompagnée d’un libellé sur les écrans suffisamment larges.
- **Action métier compacte** : fond sombre, contour fin, icône et libellé Manrope ; elle emploie le vert pour valider, le rouge pour refuser et l’or pour consulter un détail ou réinitialiser.

Une carte ou un panneau ne doit présenter qu’une action visuellement dominante à la fois.

### 10.3 Message de confiance

Le message de confiance associe une icône de verrou ou de bouclier, un intitulé doré et une précision en beige atténué. Il se place après le contenu principal et ne concurrence pas l’action principale.

## 11. Mouvement et interactions

Les animations restent courtes, discrètes et fonctionnelles :

- entrée de page : fondu accompagné d’un déplacement vertical de `10 px` sur `550 ms` ;
- survol d’une action principale : remontée de `2 px` et légère hausse de luminosité sur `200 ms` ;
- focus d’un champ : renforcement de la bordure et halo doré discret.

La préférence système `prefers-reduced-motion` doit être respectée. Les animations décoratives continues ne font pas partie de la v0.

Tous les éléments interactifs doivent conserver un focus clavier visible. Le traitement graphique commun des focus de boutons et de liens reste à préciser dans une version ultérieure.

## 12. Ton éditorial

Le ton est élégant, direct et rassurant :

- s’adresser à l’utilisateur avec « vous » ;
- privilégier des phrases courtes ;
- employer des verbes d’action explicites ;
- limiter les superlatifs ;
- réserver les formulations évocatrices aux accroches ;
- employer « Médusa » avec son accent dans les textes.

Les messages fonctionnels doivent rester plus clairs que décoratifs, notamment pour les erreurs, confirmations et consignes de sécurité.

## 13. Accessibilité minimale

- Préserver un contraste lisible entre texte et fond photographique.
- Ne pas transmettre une information uniquement par la couleur ou par une icône.
- Conserver des labels explicites pour les champs.
- Fournir un nom accessible aux boutons composés uniquement d’une icône.
- Conserver un focus clavier visible pour chaque contrôle.
- Respecter la préférence de réduction des mouvements.
- Vérifier les textes de petite taille et les contrastes avant toute généralisation à de nouveaux écrans.

## 14. Interface métier — Admin Clients

L’écran Admin Clients constitue la première référence pour les interfaces métier denses. Il prolonge l’identité Médusa avec une composition plus fonctionnelle : la hiérarchie, la lisibilité et la vitesse de lecture priment sur l’ornement.

### 14.1 Shell applicatif et navigation

Sur grand écran, le shell repose sur deux zones :

- une barre latérale de `254 px`, sur toute la hauteur utile ;
- une zone de contenu fluide, avec `min-width: 0` afin de permettre le redimensionnement et le défilement interne des données.

La barre latérale emploie un fond noir chaud et un séparateur métier fin. Elle réunit le logo officiel et son libellé « Admin » séparé, la navigation principale, les réglages puis l’identité du compte. L’entrée active associe une surface bronze très discrète, un accent doré et un contraste de texte renforcé ; l’état courant ne repose donc pas sur la couleur seule.

Les contrôles de navigation utilisent des icônes Lucide accompagnées d’un libellé. Même lorsqu’une destination n’est pas encore branchée, ils conservent une sémantique de bouton, un ordre de tabulation cohérent et un focus visible.

### 14.2 Composition, surfaces et densité

Le contenu suit une grille verticale stable : en-tête de page, onglets, message d’information, filtres puis tableau. L’en-tête associe le titre et sa description à gauche, et le sélecteur de période à droite lorsque la largeur le permet.

Les règles suivantes s’appliquent :

- le titre de page utilise Cormorant Garamond ; les navigations, filtres, données et actions utilisent Manrope ;
- les informations métier courantes se situent principalement entre `12 px` et `14 px`, avec une interligne suffisante ;
- les panneaux restent noirs ou brun-noir, délimités par une bordure fine et un rayon de `6 px` ;
- les lignes de tableau utilisent le séparateur `rgba(184, 124, 37, 0.22)` et une hauteur de référence proche de `51–52 px` ;
- les cadres Art déco complexes ne sont pas répétés autour des surfaces fonctionnelles ;
- les ombres restent noires et discrètes, sans halo global doré.

### 14.3 Onglets et message d’information

Les onglets reposent sur une ligne horizontale commune. L’onglet actif combine texte doré et soulignement ; un compteur peut être présenté dans un badge compact de rayon `7 px`. Le compteur complète le libellé et ne doit pas être l’unique nom accessible de l’onglet.

Le message d’information emploie une surface sombre bordée, une icône dans un fond `rgba(142, 91, 24, 0.22)`, un intitulé ivoire et une explication beige. Il informe sans concurrencer les actions du tableau et utilise une région sémantique adaptée lorsque son contenu doit être annoncé.

### 14.4 Recherche et filtres

La zone de filtrage réunit une recherche principale, un filtre de date et une action de réinitialisation. La recherche occupe l’espace disponible ; les autres contrôles gardent une largeur stable sur grand écran.

Les champs suivent le traitement défini en section 10.1. Chaque contrôle possède un nom accessible. Une recherche compacte peut utiliser un label visuellement masqué, mais son placeholder ne remplace jamais ce label. Les filtres visibles conservent leur label au-dessus du contrôle. L’action de réinitialisation associe une icône et un texte explicite.

### 14.5 Tableau, actions et pagination

Les données tabulaires sont rendues avec une structure de tableau sémantique. Les en-têtes identifient leurs colonnes et les contrôles de tri exposent leur état aux technologies d’assistance. Les avatars circulaires à initiales facilitent le balayage visuel mais ne remplacent jamais le nom textuel du client.

Les actions de ligne sont des variantes compactes de même poids visuel :

- « Valider » utilise le succès `#66B873` et sa bordure dédiée ;
- « Refuser » utilise le danger `#EF4138` et sa bordure dédiée ;
- « Voir les détails » utilise l’accent fonctionnel `#D69A2B`.

Chaque action associe une icône à un libellé. Leur fond reste sombre afin de conserver une hiérarchie secondaire par rapport au contenu et d’éviter plusieurs actions dominantes dans une même ligne.

Le pied du tableau présente le résumé des résultats, les pages disponibles et le nombre de lignes par page. La page courante combine bordure dorée, contraste de texte et état accessible. Les flèches seules reçoivent un nom accessible. Les contrôles de pagination utilisent un rayon de `4 px`.

### 14.6 Responsive

Les seuils de référence de l’administration sont `1100 px`, `700 px` et `320 px` :

- au-dessus de `1100 px`, la barre latérale de `254 px` reste visible et le contenu est fluide ;
- à `1100 px` et moins, la barre latérale devient un tiroir superposé de largeur `min(310px, calc(100vw - 52px))`, avec un bouton d’ouverture clairement nommé, un contrôle de fermeture et un voile de fond ;
- à `700 px` et moins, l’en-tête, les filtres et la pagination s’empilent, les onglets peuvent défiler horizontalement et les marges deviennent plus compactes ;
- à `320 px`, le tiroir utilise `calc(100vw - 24px)` afin de préserver une marge visible.

Le tableau conserve sa structure et défile horizontalement dans son conteneur lorsque toutes ses colonnes ne tiennent plus. Il ne se transforme pas automatiquement en cartes. Le focus doit rester visible pendant ce défilement, le contenu ne doit pas provoquer de débordement global, et les commandes de ligne doivent rester utilisables au clavier comme au tactile.

### 14.7 États et interactions

Tous les contrôles métier prévoient au minimum les états repos, survol, focus visible, actif ou sélectionné et désactivé. Le survol renforce légèrement la bordure ou la luminosité sans déplacement susceptible de perturber un tableau dense. Le focus utilise un contour suffisamment contrasté et ne se confond pas avec l’état actif.

Les états de validation et de refus associent couleur, icône et texte. Un contrôle désactivé conserve son libellé lisible, réduit son contraste sans disparaître et ne réagit pas au survol. Les changements courts respectent `prefers-reduced-motion` conformément à la section 11.

## 15. Éléments non figés en v0

Les éléments suivants nécessitent encore des écrans métier représentatifs avant d’être intégrés à la charte :

- graphiques, indicateurs agrégés et tableaux de bord analytiques ;
- fiches détaillées et formulaires métier complexes ;
- modales, notifications temporaires, infobulles et panneaux de détail latéraux ;
- badges de statut métier autres que le compteur d’onglet ;
- états vide, chargement, erreur système et chargement progressif des données ;
- variantes de boutons qui ne sont ni les actions publiques existantes ni les actions compactes de l’administration ;
- échelle complète des espacements, rayons, ombres et niveaux d’élévation ;
- règles officielles de protection et véritables variantes du logo, le libellé « Admin » n’étant pas une variante ;
- comportement des graphiques et visualisations de données.

Ces éléments ne doivent pas être déduits automatiquement des écrans d’authentification ni du seul écran Admin Clients. Leur conception devra prolonger les fondations de cette v0 tout en privilégiant la lisibilité et l’efficacité des usages métier.

## 16. Références d’implémentation

Les écrans de référence de la v0 sont :

- [`PortalChooserPage`](../src/pages/PortalChooserPage.tsx) ;
- [`LoginPage`](../src/pages/LoginPage.tsx) ;
- [`RegisterPage`](../src/pages/RegisterPage.tsx) ;
- [`AdminPage`](../src/pages/AdminPage.tsx), pour les conventions métier de la section 14.

Les styles actuellement associés sont centralisés dans [`src/styles.css`](../src/styles.css). Toute future évolution de la charte devra vérifier la cohérence entre ce document, les composants partagés et leur rendu réel.
