# Charte graphique Médusa — v0.3

## 1. Statut et périmètre

Cette charte formalise l’identité visuelle établie dans le frontend Médusa. La v0.3 couvre les interfaces publiques, les parcours d’accès et d’inscription, l’écran « Demande reçue », les interfaces d’administration Clients et Commandes, ainsi que l’interface client « Ma collection » et la consultation des exemplaires d’un produit.

Elle complète la v0.2 avec l’ouverture des cartes de produits et la grille des exemplaires d’un groupe. Les appellations Admin Clients et Admin Commandes désignent ici les écrans d’administration ; le libellé visible de cet espace dans la barre latérale est « Représentant ». Le libellé « Client » identifie l’espace de consultation de la collection.

Elle fixe :

- le territoire visuel de la marque ;
- la palette principale ;
- les familles typographiques et leurs rôles ;
- le style iconographique ;
- le traitement des images, cadres, cartes, champs et actions principales ;
- les principes de composition, de mouvement et d’adaptation responsive déjà éprouvés ;
- les conventions de shell applicatif, de navigation, de filtrage et de présentation des données pour les interfaces métier ;
- les badges de statut, modales de décision, messages de résultat et états fonctionnels existants.
- les conventions de la collection client : action catalogue, regroupement par produit, consultation d’un groupe, grilles, cartes et pagination.

Les conventions métier définies dans cette version s’appliquent aux écrans décrits en sections 14 et 15. Les variantes absentes de ces écrans restent hors périmètre, conformément à la section 16. Les valeurs d’implémentation documentées ne constituent pas une certification du rendu ou de l’accessibilité : les exigences de lisibilité, de focus et d’interaction restent à vérifier dans le navigateur.

## 2. Territoire de marque

L’univers Médusa est **sombre, précieux, mystérieux et intemporel**. Il associe une esthétique mythologique à des codes de luxe contemporains.

Les principes directeurs sont les suivants :

- une dominante noire ou brun-noir ; les interfaces métier peuvent utiliser des noirs plus neutres, réchauffés par les accents dorés ;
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

Le bouton principal des parcours publics utilise :

- une bordure bronze `#B3731C` ;
- un dégradé vertical de `#9B621D` vers `#603A12` ;
- un texte ivoire ;
- une ombre sombre et une fine lumière intérieure ;
- des angles droits, en cohérence avec les cadres architecturés.

### 3.3 Règles d’usage

- L’or est réservé à la marque, aux actions importantes, aux icônes et aux repères de hiérarchie.
- L’ivoire porte les informations essentielles ; le beige atténué porte les informations secondaires.
- Les grandes surfaces restent noires ou brun-noir ; les noirs neutres définis pour l’administration sont admis sur les écrans métier.
- Les bordures et ornements peuvent employer des versions transparentes des ors de référence.
- Le blanc pur ne doit pas remplacer l’ivoire dans les interfaces de marque.
- Les nombreuses nuances intermédiaires actuellement utilisées pour les dégradés et les ombres sont des ajustements de rendu, pas de nouvelles couleurs de référence.

### 3.4 Couleurs sémantiques de l’administration

Les interfaces Clients et Commandes utilisent une palette sémantique limitée :

| Rôle | Valeur | Usage |
| --- | --- | --- |
| Succès | `#66B873` | Validation, client actif, commande terminée et réussite d’une opération |
| Bordure de succès | `rgba(61, 146, 75, 0.72)` | Contour des actions de validation |
| Danger | `#EF4138` | Refus, annulation, client suspendu et commande annulée |
| Bordure de danger | `rgba(214, 42, 34, 0.78)` | Contour des actions de refus |
| Information et accent fonctionnel | `#D69A2B` | Information, détail, sélection et commande à valider |
| Traitement en cours | `#69AAF2` | Commande en cours, compteur et bandeau associés |
| Bordure de traitement en cours | `rgba(73, 139, 213, 0.68)` | Contour des badges bleus |
| Accent fonctionnel atténué | `#B98029` | Texte ou contour secondaire de l’administration |
| Surface d’information | `rgba(142, 91, 24, 0.22)` | Fond discret d’une icône ou d’un repère informatif |
| Bordure métier | `rgba(184, 124, 37, 0.22)` | Délimitations des panneaux et ligne commune des onglets |
| Séparateur de ligne | `rgba(184, 124, 37, 0.13)` | Lignes de tableaux ; atténuation à `0.08` sur la dernière ligne |

Ces couleurs restent ponctuelles et s’accompagnent d’un libellé explicite. Le bleu est réservé au traitement des commandes en cours, sans devenir une couleur de marque. L’état de navigation actif reste doré, indépendamment de la couleur du statut métier.

Une confirmation de réussite peut être verte même après un refus ou une annulation : elle indique que l’opération a abouti. Le libellé doit nommer son résultat sans ambiguïté. Les boutons de modale peuvent utiliser un dégradé rouge ou vert ; les grandes surfaces de page restent sombres.

### 3.5 Surfaces et textes des interfaces métier

| Rôle | Valeur | Usage |
| --- | --- | --- |
| Fond métier | `#060707` | Fond général du shell métier |
| Surface sombre | `#0B0C0C` | Référence de surface, notamment des modales |
| Ivoire administratif | `#EEE6DA` | Texte principal métier |
| Texte secondaire administratif | `#A9A19A` | Descriptions et informations secondaires |

Les panneaux et la barre latérale peuvent employer des dégradés de noirs neutres et des voiles bronze discrets. Ces variantes prolongent la palette publique sans imposer son fond photographique aux interfaces métier.

## 4. Typographie

### 4.1 Familles

Deux familles composent l’identité typographique :

- **Cormorant Garamond** : titres, accroches, sous-titres éditoriaux, actions principales publiques, onglets métier et titres courts des messages ;
- **Manrope** : texte courant, navigation latérale, formulaires, labels, messages, données et actions métier.

Les graisses disponibles sont :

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
| Titre de page métier | Cormorant Garamond 500 | `38–44 px`, `35 px` à `320 px` | Ivoire, interligne `1` |
| Description de page métier | Manrope 300 | `15 px`, `13 px` sur mobile | Interligne `1.5` |
| Onglet métier | Cormorant Garamond 500 | `16 px` | État actif doré et souligné |
| Titre de bandeau métier | Cormorant Garamond 500 | `17 px`, `16 px` sur mobile | Ivoire |
| Titre de modale | Cormorant Garamond 500 | `31 px`, `28 px` sur mobile | Centré, interligne `1.12` |
| Titre d’état vide, chargement ou erreur | Cormorant Garamond 500 | `23 px` | Ivoire, interligne `1.2` |
| Donnée, badge ou action métier compacte | Manrope 400–500 | `12 px` | Couleur selon le rôle |
| Surtitre de modale | Manrope 500 | `10 px` | Capitales, espacement des lettres de `0.16em` |

Les tailles de `10–11 px` sont réservées aux mentions secondaires et repères courts. La taille de `12 px` est également utilisée pour les données et contrôles métier compacts ; sa lisibilité et son contraste doivent être vérifiés avant généralisation.

### 4.3 Règles typographiques

- Cormorant Garamond ne doit pas être utilisée pour de longs paragraphes ou des données métier ; les initiales décoratives d’avatar constituent une exception, accompagnée du nom en Manrope.
- Manrope reste la police de lecture et d’interaction.
- Les titres et actions utilisent une casse naturelle. Les capitales sont limitées aux surtitres discrets de modale et aux repères de section de la navigation, tels que « Gestion ».
- Les textes sont concis et disposent d’un espace suffisant autour d’eux.
- Une police supplémentaire ne doit pas être introduite sans évolution explicite de la charte.

## 5. Logo

Le logo de référence est [`public/medusa-logo.png`](../public/medusa-logo.png). Il associe l’emblème de Médusa au nom de la marque dans un rendu doré.

Règles d’usage :

- conserver strictement les proportions du fichier source ;
- utiliser le logo sur un fond sombre offrant un contraste suffisant ;
- ne pas recolorer, déformer, incliner ou recomposer le logo ;
- ne pas séparer l’emblème du nom ;
- conserver son rendu net et éviter les effets additionnels, hors ombre portée sombre et discrète déjà utilisée ;
- fournir le texte alternatif `Médusa` lorsqu’il est présenté comme une image informative.

Dans le shell métier, le logo officiel reste inchangé. Le libellé de contexte « Représentant » ou « Client » est un élément textuel séparé, placé sous le logo ; il ne doit être ni intégré au fichier image, ni présenté comme une variante recomposée du logo. Sa fonction est d’indiquer l’espace courant, pas de modifier la marque.

Les largeurs publiques de référence se situent entre `285 px` et `330 px`, avec `300 px` dans les formulaires de connexion et d’inscription. Dans la barre latérale métier, le logo utilise `min(190px, 100%)`. Ces dimensions décrivent les compositions actuelles ; la zone de protection, la taille minimale officielle et les variantes monochromes ne sont pas encore définies.

## 6. Photographie et arrière-plans

L’image de référence des parcours publics est [`public/medusa-salon-guardian-v5.png`](../public/medusa-salon-guardian-v5.png).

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
- Les modales de décision utilisent un rayon de `8 px`.
- Les champs et contrôles compacts utilisent un rayon discret de `5 px`.
- Les actions compactes et contrôles de pagination utilisent un rayon de `4 px`.
- Les badges compteurs utilisent un rayon de `7 px`.
- Les badges clients utilisent un rayon de `4 px` ; les badges commandes, `5 px`.
- Les boutons principaux publics restent rectangulaires ; les boutons de modale utilisent un rayon de `5 px`.
- Le cercle est réservé aux icônes emblématiques ou informatives, aux boutons de retour et de fermeture, aux avatars d’initiales et aux points de statut.
- Les grands rayons arrondis et les formes en pilule ne sont pas des références pour les cartes, badges et actions.

### 7.4 Ombres

Les ombres sont profondes, diffuses et noires. Elles servent à détacher les panneaux du décor photographique ou les modales de leur arrière-plan. Un halo sémantique local est admis autour d’un point de statut ou de l’icône d’une modale ; il ne doit pas produire un effet lumineux ou coloré autour de l’ensemble de l’interface.

## 8. Iconographie

La bibliothèque de référence est **Lucide**.

Règles :

- employer des icônes en contour, sans remplissage ;
- conserver un trait fin, généralement compris entre `1.25` et `1.4` ;
- autoriser `1.45–1.5` dans la navigation et les modales, et `1.6–1.7` pour les actions métier compactes ;
- utiliser l’or lumineux pour les icônes de marque ou de confiance ;
- utiliser des tailles proches de `19–23 px` dans les contrôles, et `17–18 px` dans les actions métier compactes ;
- utiliser `24–28 px` pour les icônes des bandeaux et modales, `34 px` pour les états de tableau et `38–39 px` pour les icônes publiques mises en avant ; l’écran « Demande reçue » utilise une horloge de `48 px` ;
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

Les champs publics utilisent une surface noire translucide, une bordure dorée fine, un rayon de `5 px`, une icône linéaire dorée et un texte ivoire. Au focus, la bordure devient plus lumineuse et un halo doré discret apparaît. Les contrôles métier reprennent ce traitement avec les surfaces et textes administratifs ; leurs icônes peuvent reprendre la couleur du texte fonctionnel.

Le label reste visible au-dessus du champ. Le placeholder ne remplace jamais le label.

### 10.2 Actions

- **Action principale publique** : bouton pleine largeur, dégradé bronze, bordure dorée, libellé en Cormorant Garamond et flèche alignée à droite.
- **Action secondaire textuelle** : texte or lumineux, éventuellement souligné, sans surface dominante.
- **Retour** : icône flèche dans un cercle doré, accompagnée d’un libellé sur les écrans suffisamment larges ; son nom accessible doit être conservé lorsque ce libellé est masqué sur mobile.
- **Action métier compacte** : fond sombre, contour fin, icône et libellé Manrope ; elle emploie le vert pour valider ou terminer, le rouge pour refuser ou annuler et l’or pour consulter un détail ou réinitialiser.
- **Action de modale** : libellé Manrope, rayon de `5 px`, hauteur minimale de `44 px` ; la décision principale utilise un dégradé rouge ou vert, l’action secondaire une surface sombre à contour discret (section 14.9).

Une carte ou un panneau ne doit présenter qu’une action visuellement dominante à la fois.

### 10.3 Message de confiance

Le message de confiance associe une icône de verrou ou de bouclier, un intitulé doré et une précision en beige atténué. Il se place après le contenu principal et ne concurrence pas l’action principale.

### 10.4 Erreurs et soumission des formulaires

Un champ invalide associe une bordure rouge atténuée `#C86D64`, un halo discret et un message adjacent `#E99A91`, en `11 px`. Le champ expose `aria-invalid` et référence son message avec `aria-describedby`.

L’erreur générale de formulaire utilise un texte `#F0B1AA`, un fond `rgba(112, 33, 28, 0.28)`, une bordure rouge atténuée et un rayon de `5 px`. Les erreurs sont annoncées avec une sémantique d’alerte. Elles indiquent clairement le problème et, lorsque possible, le moyen de le corriger.

Pendant l’envoi, le formulaire expose son état occupé, le bouton principal est désactivé et son libellé indique l’opération en cours. Son opacité est réduite à `0.62`, sans mouvement ni hausse de luminosité au survol.

### 10.5 Attente d’inscription et état de session

L’écran « Demande reçue » reprend la composition publique : logo, titre, accroche, séparateur, panneau couronné et message de sécurité. Une horloge dorée de `48 px`, un titre et un texte explicite indiquent que l’inscription attend une validation ; une action principale permet de revenir à la connexion.

Les états de restauration ou d’indisponibilité de session utilisent une composition minimale centrée sur un fond noir chaud, avec un message et, en cas d’indisponibilité, un lien « Se reconnecter ». Ils restent distincts des messages métier à l’intérieur des tableaux.

## 11. Mouvement et interactions

Les animations restent courtes, discrètes et fonctionnelles :

- entrée de page publique : fondu accompagné d’un déplacement vertical de `10 px` sur `550 ms` ;
- entrée de page métier : fondu accompagné d’un déplacement vertical de `5 px` sur `350 ms` ;
- entrée de modale : fondu, déplacement vertical de `8 px` et passage d’une échelle de `0.985` à `1` sur `220 ms` ; voile en fondu sur `180 ms` ;
- survol d’une action principale publique : remontée de `2 px` et légère hausse de luminosité sur `200 ms` ;
- survol métier : changement discret de couleur ou de luminosité, sans déplacement ; une pression peut produire un déplacement de `1 px` ;
- indicateur de traitement animé : rotation de `800 ms`, répétée uniquement pendant l’opération ; un texte précise toujours l’état ;
- focus d’un champ : renforcement de la bordure et halo doré discret.

La préférence système `prefers-reduced-motion` doit être respectée. Dans l’administration, les animations de page, de modale et de rotation sont supprimées, ainsi que les transitions des principaux contrôles. Le texte de chargement reste disponible lorsque l’icône est statique. Les animations décoratives continues sont exclues.

Tous les éléments interactifs doivent conserver un focus clavier visible. Dans les interfaces métier, les boutons, liens, champs et sélecteurs utilisent un contour doré `#D69A2B` de `2 px`, décalé de `3 px`. Les résumés de données et messages d’erreur recevant le focus reprennent ce contour. Le traitement commun des boutons et liens publics reste à préciser ; leur focus natif ne doit pas être supprimé sans remplacement visible.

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
- Annoncer les chargements et résultats sans déplacer inutilement le focus ; réserver les alertes aux erreurs nécessitant une attention immédiate.
- Donner aux modales un titre accessible, une description, un focus initial pertinent et un point de retour à leur fermeture.
- Vérifier les textes de petite taille et les contrastes avant toute généralisation à de nouveaux écrans.

## 14. Interfaces métier communes et administration

Les écrans d’administration Clients, demandes d’inscription et Commandes, ainsi que la collection client, constituent les références pour les interfaces métier. Ils prolongent l’identité Médusa avec une composition plus fonctionnelle : la hiérarchie, la lisibilité et la vitesse de lecture priment sur l’ornement.

### 14.1 Shell applicatif et navigation

Sur grand écran, le shell repose sur deux zones :

- une barre latérale de `254 px`, sur toute la hauteur utile ;
- une zone de contenu fluide, avec `min-width: 0` afin de permettre le redimensionnement et le défilement interne des données.

La barre latérale emploie un fond noir neutre, des accents bronze et un séparateur métier fin. Elle réunit le logo officiel, un libellé de contexte séparé, la navigation principale et une zone de pied. Le contexte est nommé « Représentant » dans l’administration et « Client » dans l’espace collection ; il ne constitue pas une variante du logo. L’entrée active associe une surface bronze discrète, un accent doré et un contraste de texte renforcé ; l’état courant ne repose donc pas sur la couleur seule.

La barre latérale du représentant présente « Clients » et « Commandes ». La barre latérale client présente « Ma collection » et « Mes commandes ». Dans les deux espaces, la déconnexion est isolée en pied sous un séparateur. Une destination non implémentée conserve sa place et suit le traitement des destinations indisponibles décrit ci-dessous.

Les contrôles de navigation utilisent des icônes Lucide accompagnées d’un libellé. Les destinations disponibles sont des liens exposant la page courante. Les destinations non disponibles restent des boutons avec `aria-disabled="true"`, sans action, mais accessibles au clavier et dotés d’un focus visible.

### 14.2 Composition, surfaces et densité

Le contenu commence par un en-tête avec titre et description. Il peut recevoir une action principale contextualisée, alignée à droite sur grand écran et empilée sous le texte à `700 px` et moins. L’en-tête ne comporte pas de sélecteur de période. La suite dépend de la vue :

- tous les clients : filtres, puis tableau ;
- demandes d’inscription : bandeau lorsque le total est connu, éventuel message d’erreur, puis tableau, sans barre de filtres ;
- commandes : filtres, éventuel bandeau associé au statut, messages de résultat éventuels, puis tableau.
- collection client : recherche et tri, résumé, grille de produits regroupés, puis pagination.

Cette structure autorise l’omission des blocs inutiles. Un bandeau informatif ne doit pas être ajouté uniquement pour reproduire une autre page.

Les règles suivantes s’appliquent :

- les titres, onglets et titres courts de bandeau utilisent Cormorant Garamond ; la navigation latérale, les filtres, données et actions métier utilisent Manrope ;
- les informations métier courantes se situent principalement entre `12 px` et `14 px`, avec une interligne suffisante ;
- les panneaux utilisent les noirs administratifs, une bordure `rgba(184, 124, 37, 0.22)` et un rayon de `6 px` ;
- les lignes de tableau utilisent le séparateur `rgba(184, 124, 37, 0.13)` et une hauteur de référence de `52 px` ; les en-têtes ont une hauteur de `42 px` ;
- les cadres Art déco complexes ne sont pas répétés autour des surfaces fonctionnelles ;
- les ombres restent noires et discrètes, sans halo global doré.

### 14.3 Onglets et message d’information

Les onglets reposent sur une ligne horizontale commune. L’onglet actif combine texte doré et soulignement ; un compteur peut être présenté dans un badge compact de rayon `7 px`. Le compteur complète le libellé et ne doit pas être l’unique nom accessible de l’onglet.

Les commandes proposent les onglets « Toutes les commandes », « À valider », « En cours », « Terminées » et « Annulées ». Leurs compteurs reprennent la couleur du statut ; le soulignement de sélection reste doré. Les onglets exposent leur sélection et leur panneau associé, avec navigation clavier par flèches, Début et Fin.

Le message d’information emploie une surface sombre bordée, une icône dans un fond `rgba(142, 91, 24, 0.22)`, un intitulé ivoire et une explication beige. Il informe sans concurrencer les actions du tableau et utilise une région sémantique adaptée lorsque son contenu doit être annoncé.

Les bandeaux de commandes conservent cette composition avec une icône cerclée et un fond légèrement plus discret. La variante « En cours » utilise le bleu sémantique pour l’icône, sa bordure et un voile de fond limité.

### 14.4 Recherche et filtres

La zone de filtrage réunit une recherche par nom ou adresse e-mail, un filtre de statut et une action de réinitialisation. Les clients proposent « Tous les statuts », « Actif » et « Suspendu ». Les commandes reprennent les statuts de leurs onglets ; le sélecteur disparaît lorsqu’un onglet impose déjà un statut précis. La recherche occupe l’espace disponible ; les autres contrôles gardent une largeur stable sur grand écran.

Les champs ont une hauteur minimale de `44 px`. Les filtres de date et le composant `RequestFilters`, non monté dans les écrans actuels, ne constituent pas une référence active de cette version.

Les champs suivent le traitement défini en section 10.1. Chaque contrôle possède un nom accessible. Une recherche compacte peut utiliser un label visuellement masqué, mais son placeholder ne remplace jamais ce label. Les filtres visibles conservent leur label au-dessus du contrôle. L’action de réinitialisation associe une icône et un texte explicite.

Les sélecteurs métier utilisent une liste personnalisée afin d’éviter le rendu variable des menus natifs. Le contrôle fermé conserve une surface noire, une bordure bronze, un rayon de `5 px` et un chevron Lucide ; son état ouvert renforce la bordure dorée et retourne le chevron. La liste reprend la surface `#0B0C0C`, une bordure dorée fine, une ombre noire profonde et la largeur du contrôle. Les options ont une hauteur minimale de `40 px`, portée à `44 px` sous `700 px`. Le survol ou l’option parcourue au clavier reçoit un voile bronze discret ; la sélection combine un fond bronze atténué, une coche dorée et un texte ivoire, sans reprendre la sélection bleue du système.

Les options de statut peuvent présenter un point sémantique — or pour « À valider », bleu pour « En cours », vert pour un état actif ou terminé et rouge pour un état suspendu ou annulé. Ce point reste décoratif et accompagne toujours un libellé. Le contrôle expose son état ouvert, la liste et l’option active aux technologies d’assistance. Entrée et Espace ouvrent ou sélectionnent, les flèches parcourent les options, Début et Fin atteignent les extrémités, et Échap referme sans modifier la valeur.

### 14.5 Tableau, actions et pagination

Les données tabulaires sont rendues avec une structure de tableau sémantique. Les en-têtes identifient leurs colonnes et les contrôles de tri exposent leur état aux technologies d’assistance. Les avatars circulaires à initiales facilitent le balayage visuel mais ne remplacent jamais le nom textuel du client.

Les actions de ligne sont des variantes compactes de même poids visuel :

- « Valider » utilise le succès `#66B873` et sa bordure dédiée ;
- « Refuser » utilise le danger `#EF4138` et sa bordure dédiée ;
- « Voir les détails » utilise l’accent fonctionnel `#D69A2B`.

Dans les commandes, « Valider » et « Terminer » utilisent le vert, « Annuler » le rouge et « Voir la commande » l’or. Les colonnes et actions varient selon le statut : les vues de traitement privilégient les actions, les autres vues présentent le statut. « Voir la commande » reste disponible dans toutes les vues.

Chaque action associe une icône à un libellé. Leur fond reste sombre afin de conserver une hiérarchie secondaire par rapport au contenu et d’éviter plusieurs actions dominantes dans une même ligne.

Le résumé des résultats se situe au-dessus des données ; le pied du tableau complète cette information avec la plage affichée, les pages disponibles et le nombre de lignes par page. La page courante combine bordure dorée, contraste de texte et état accessible. Les flèches seules reçoivent un nom accessible. Les contrôles de pagination utilisent un rayon de `4 px`. Le sélecteur du nombre de lignes reprend le composant métier décrit en section 14.4 et ouvre sa liste vers le haut pour rester visible au bord inférieur du tableau.

### 14.6 Responsive

Les seuils de référence des interfaces métier sont `1100 px`, `700 px` et `320 px` :

- au-dessus de `1100 px`, la barre latérale de `254 px` reste visible et le contenu est fluide ;
- à `1100 px` et moins, la barre latérale devient un tiroir superposé de largeur `min(310px, calc(100vw - 52px))`, avec un bouton d’ouverture clairement nommé, un contrôle de fermeture et un voile de fond ;
- à `700 px` et moins, les filtres s’empilent, le pied du tableau se réorganise sur plusieurs lignes, les onglets peuvent défiler horizontalement et les marges deviennent plus compactes ; les actions métier et boutons de pagination atteignent une hauteur minimale de `44 px` ;
- à `320 px`, le tiroir utilise `calc(100vw - 24px)` afin de préserver une marge visible.

Le tableau conserve sa structure et défile horizontalement dans son conteneur lorsque toutes ses colonnes ne tiennent plus. Il ne se transforme pas automatiquement en cartes. Le focus doit rester visible pendant ce défilement, le contenu ne doit pas provoquer de débordement global, et les commandes de ligne doivent rester utilisables au clavier comme au tactile.

### 14.7 États et interactions

Tous les contrôles métier prévoient au minimum les états repos, survol, focus visible, actif ou sélectionné et désactivé. Le survol renforce légèrement la bordure ou la luminosité sans déplacement susceptible de perturber un tableau dense. Le focus utilise un contour suffisamment contrasté et ne se confond pas avec l’état actif.

Les états de validation et de refus associent couleur, icône et texte. Un contrôle désactivé conserve son libellé lisible, réduit son contraste sans disparaître et ne réagit pas au survol. Les changements courts respectent `prefers-reduced-motion` conformément à la section 11.

Les contrôles temporairement bloqués pendant une requête sont désactivés pour éviter les doubles actions. Les commandes indisponibles exposées avec `aria-disabled` peuvent conserver leur contraste et leur place dans l’ordre de tabulation ; leur activation doit rester sans effet.

### 14.8 Badges de statut

| Variante | Forme et dimensions | Contenu et couleur |
| --- | --- | --- |
| Compteur d’onglet | Rayon `7 px`, hauteur `23 px`, largeur minimale `29 px` | Nombre en Manrope `12 px` ; or ou couleur du statut de commande |
| Statut client | Rayon `4 px`, hauteur minimale `31 px`, marge intérieure horizontale `13 px` | « Actif » en vert ou « Suspendu » en rouge |
| Statut commande | Rayon `5 px`, hauteur minimale `31 px`, marge intérieure horizontale `12 px` | Point de `7 px` et libellé ; or, bleu, vert ou rouge selon le statut |

Les badges de statut utilisent une surface noire translucide `rgba(5, 6, 6, 0.48)` et une bordure sémantique fine. Le point de commande peut recevoir un halo local discret ; il reste décoratif et ne remplace pas le libellé. Les badges ne prennent pas la forme de boutons interactifs.

### 14.9 Modales de décision, de résultat et de consultation

Les références sont `AdminDecisionDialog` pour la confirmation de validation ou de refus d’inscription et le résultat d’une décision, et `OrderTransitionDialog` pour valider, terminer ou annuler une commande. Leur traitement commun comprend :

- une largeur de `min(520px, calc(100vw - 32px))`, un rayon de `8 px` et un défilement interne si la hauteur disponible est insuffisante ;
- une surface noire neutre, une bordure teintée selon la décision et une ombre noire profonde ;
- un voile `rgba(2, 3, 3, 0.78)` avec un flou de `4 px` ;
- une icône dans un cercle de `58 px`, un surtitre discret, un titre centré et une description nommant le client ou la commande concernés ;
- une action secondaire sombre et une action principale en Manrope : dégradé rouge pour confirmer un refus ou une annulation, vert pour confirmer une validation, une finalisation ou fermer un résultat réussi ;
- à `700 px` et moins, une largeur maximale de `520 px` laissant au moins `24 px` au total autour de la modale et des boutons empilés, pleine largeur.

Toute action « Valider » dans les tableaux d’inscriptions et de commandes ouvre une confirmation avant l’appel API. Le texte identifie le client et précise la conséquence : activation du compte pour une inscription, passage au statut « En cours » pour une commande. La commande est également identifiée par sa date et son heure. Les boutons sont « Retour » et « Confirmer la validation » ; pendant la requête, ce dernier affiche « Validation en cours… ».

Les confirmations utilisent un dialogue modal avec une sémantique `alertdialog`, un titre et une description accessibles. Le focus initial va à l’action permettant de revenir sans confirmer ; un message de réussite place le focus sur « Fermer ». La fermeture par Échap, croix ou clic sur le voile est admise au repos. Pendant le traitement, la fermeture et les doubles validations sont bloquées ; l’action principale conserve un libellé de progression, un état `aria-disabled` et un indicateur de chargement. Le focus reste dans la modale, puis revient au déclencheur ou à un repère pertinent du tableau si la ligne a disparu.

La réussite d’une décision d’inscription est présentée dans une modale. Le résultat d’une action sur une commande est présenté dans la page selon la section 14.10 ; ces retours ne nécessitent pas tous une modale.

Les fiches « Voir la commande », « Voir le profil » et « Voir les détails » utilisent une modale de consultation commune. Elle reprend la surface, le voile, le rayon, l’ombre et le mouvement des modales de décision, mais privilégie la lecture de données :

- une largeur de `min(660px, calc(100vw - 32px))` et un accent doré non sémantique ;
- un en-tête aligné à gauche avec une icône cerclée, un surtitre, un titre et un badge de statut explicite ;
- des sections fonctionnelles sombres à bordure bronze discrète, organisées en une grille de deux colonnes ;
- une référence technique en caractères monospace, autorisée à revenir à la ligne sans provoquer de débordement ;
- une croix et une action « Fermer » à contour doré, sans action métier concurrente ;
- sous `700 px`, une marge totale minimale de `24 px`, une grille ramenée à une colonne et l’action de fermeture en pleine largeur.

Une modale de consultation utilise la sémantique `dialog`, contrairement aux confirmations qui utilisent `alertdialog`. Le focus initial va à « Fermer ». La fermeture par Échap, croix ou clic sur le voile est admise et le focus revient au contrôle ayant ouvert la fiche, ou au résumé du tableau si ce contrôle n’existe plus. Les données utilisent des listes de descriptions et les dates un élément `time` afin de conserver une structure lisible par les technologies d’assistance.

### 14.10 Chargement, absence de données et messages de résultat

Les tableaux et grilles réservent une zone centrée d’au moins `260 px` de hauteur aux états de chargement, d’erreur ou d’absence de données. Elle associe une icône dorée de `34 px`, un titre en Cormorant Garamond `23 px` et une explication en Manrope `12 px`, avec un interligne de `1.6`.

- **Chargement** : libellé explicite et icône de chargement, animée lorsque cette variante est utilisée ; le panneau expose `aria-busy` et son résumé annonce l’état.
- **Aucune donnée ou aucun résultat** : titre et explication adaptés au contexte de la liste ; ne pas présenter cet état comme une erreur.
- **Erreur de chargement** : icône d’alerte, titre « Chargement impossible », explication et action « Réessayer » lorsqu’elle est disponible.
- **Erreur d’action** : message dans la page, bordure rouge atténuée, texte `#F0B1AA`, fond `rgba(112, 33, 28, 0.22)` et rayon de `5 px` ; il reçoit le focus lorsque l’utilisateur doit en prendre connaissance et utilise une sémantique d’alerte.
- **Réussite d’action sur une commande** : message dans la page, texte `#A8DFB0`, bordure verte atténuée et fond `rgba(31, 82, 39, 0.2)` ; une région de statut l’annonce sans interrompre la lecture.

Les actions de ligne en cours remplacent leur icône par un indicateur de traitement et adaptent leur libellé, par exemple « Validation… » ou « Finalisation… ». La mise à jour d’une liste doit préserver un point de focus cohérent, notamment lorsqu’une ligne change d’onglet ou disparaît. Ces états ne définissent pas encore de squelette de chargement, de notification flottante ou de chargement progressif.

## 15. Interface client — Ma collection

La page « Ma collection » est la référence pour la consultation d’un ensemble de produits sous forme de grille. Elle réutilise le shell métier et privilégie une lecture visuelle des produits. Son contenu ne reprend ni les onglets ni la densité tabulaire de l’administration lorsqu’ils ne répondent pas à son usage.

### 15.1 En-tête et action catalogue

L’en-tête associe le titre « Ma collection », une description courte et une action externe vers le catalogue Médusa. Sur grand écran, le texte occupe l’espace disponible et l’action est alignée à droite. Sous `700 px`, les deux blocs s’empilent et l’action occupe toute la largeur.

L’action catalogue constitue une variante d’action principale propre à l’en-tête métier :

- une largeur de référence de `270 px` et une hauteur minimale de `49 px` sur grand écran ;
- une bordure `#B3731C`, un rayon de `5 px` et un dégradé doré de `#E2AE54` vers `#BD8129` ;
- un texte sombre `#171007` en Manrope `12 px` ;
- une icône `Plus` à gauche et une icône `ExternalLink` à droite, en Lucide `18 px` avec un trait de `1.5` ;
- une mention secondaire « Vous serez redirigé vers le catalogue Médusa » en Manrope `10 px` et dans la couleur de texte secondaire métier ;
- une redirection dans l’onglet courant vers l’URL configurée ;
- un état désactivé, lisible mais atténué, lorsque l’URL est absente ou invalide.

Le survol renforce légèrement la luminosité et la bordure sans déplacer le contrôle. Le focus suit le traitement doré des contrôles métier. Cette variante n’est pas une nouvelle règle pour toutes les actions principales du produit.

### 15.2 Recherche et tri

La barre d’outils utilise une surface sombre, une bordure métier et un rayon de `6 px`. Elle contient :

- une recherche par nom de produit, occupant l’espace disponible ;
- un tri chronologique de largeur stable proposant « Ajoutés récemment » et « Ajoutés anciennement » ;
- des contrôles d’une hauteur minimale de `44 px` ;
- un espacement de `18 px` sur grand écran, ramené à `12 px` lorsque les contrôles s’empilent sous `700 px`.

Le champ de recherche possède un label accessible même lorsque celui-ci est visuellement masqué. Sa saisie peut être temporisée avant actualisation de la liste. Le tri reprend le sélecteur métier commun décrit en section 14.4. La vue ne comporte pas de filtre de période.

### 15.3 Grille et cartes regroupées

La collection regroupe les éléments appartenant au même produit. Une carte représente un produit et non une instance individuelle. Sa quantité est intégrée au titre sous la forme « Nom du produit ×3 » ; le nombre ne doit pas être présenté comme un compteur d’images.

La grille utilise des colonnes fluides de largeur minimale `250 px` et un espacement de `18 px`. À `1100 px` et moins, la largeur minimale passe à `230 px`. Sous `700 px`, l’espacement passe à `14 px` ; la grille réduit naturellement son nombre de colonnes jusqu’à une seule lorsque l’espace l’exige.

La carte de regroupement suit ces règles :

- une bordure `rgba(184, 124, 37, 0.22)`, un rayon de `6 px` et une ombre noire discrète ;
- une surface en dégradé de noirs neutres ;
- un visuel au ratio `4:3`, séparé du contenu par une bordure bronze atténuée ;
- l’image de référence du produit, issue de `product.imageUrl`, rendue avec `object-fit: cover` ;
- lorsque cette image est absente ou ne peut pas être chargée, un fond sombre avec une icône `ImageOff` dorée atténuée ;
- un titre en Cormorant Garamond `22 px`, ivoire, avec la quantité en or ;
- la date du dernier ajout en Manrope `11 px` et dans la couleur secondaire.

L’image est décorative lorsque le nom du produit est déjà fourni par le titre adjacent. La carte entière ouvre la consultation des exemplaires du produit. Elle propose un focus clavier visible et un survol doré discret, sans mouvement de la carte. Son nom accessible annonce le produit et le nombre d’exemplaires disponibles.

### 15.4 Résumé, états et pagination

Un résumé placé avant la grille annonce le nombre d’éléments et le nombre de types de produits. Il est mis à jour avec une région dynamique non interruptive. Pendant un chargement ou une erreur, son libellé décrit l’état en cours au lieu d’annoncer des totaux périmés.

Les états de chargement, d’erreur, de collection vide et de recherche sans résultat suivent la section 14.10. La zone de la collection utilise une hauteur minimale de `320 px`, ramenée à `280 px` sous `700 px`. L’erreur propose une action « Réessayer » ; une absence de données n’est pas présentée comme une erreur.

Le pied de grille comprend :

- la plage de types de produits affichée ;
- une pagination avec contrôles précédent et suivant nommés ;
- la page courante indiquée visuellement et avec `aria-current="page"` ;
- un sélecteur « Produits par page » ouvrant sa liste vers le haut.

Sur grand écran, ces trois zones sont alignées sur une grille horizontale. Sous `700 px`, le pied revient sur plusieurs lignes, le résumé occupe toute la largeur et les contrôles conservent une cible minimale de `44 px`.

### 15.5 Consultation des exemplaires d’un produit

L’ouverture d’une carte de regroupement affiche une page dédiée dans le même shell client. Un lien « Retour à ma collection », accompagné d’une flèche Lucide, précède le nom du produit et permet de revenir à la grille globale. La navigation latérale « Ma collection » reste active sur cette vue.

La barre d’outils reprend la surface et les dimensions de la collection globale. Sa recherche porte sur les noms personnalisés des exemplaires et son tri reste chronologique. La saisie est temporisée avant actualisation. Le résumé, les états fonctionnels et la pagination reprennent les conventions de la section 15.4 avec les libellés adaptés aux exemplaires.

La grille conserve les colonnes fluides, le ratio d’image `4:3`, les espacements et le responsive de la grille globale. Chaque carte représente un exemplaire et applique les priorités suivantes :

- le nom personnalisé est affiché lorsqu’il existe, sinon le nom du produit est utilisé ;
- l’image personnalisée la plus récente est affichée lorsqu’elle existe, sinon l’image du produit est utilisée ;
- si les deux images sont absentes ou ne peuvent pas être chargées, le fallback `ImageOff` est affiché ;
- la date d’ajout de l’exemplaire est présentée comme information secondaire.

Les cartes d’exemplaires ouvrent une fiche individuelle. Elles reprennent le survol, le focus visible et la surface interactive des cartes de regroupement. Leur nom accessible annonce l’exemplaire consulté.

### 15.6 Fiche individuelle d’un exemplaire

La fiche individuelle conserve le shell client et propose un retour vers le groupe du produit. Son titre utilise le nom personnalisé lorsqu’il existe, sinon le nom du produit. La date d’ajout est affichée sous le titre.

Le premier niveau de contenu associe l’image de référence unique du produit à un panneau « Informations générales ». Celui-ci présente le nom, la date d’ajout et la description du produit. Une image absente ou en erreur utilise le fallback `ImageOff`. La fiche ne comporte ni carrousel, ni référence commerciale, ni lien vers le catalogue.

La section « Mes photos » affiche les images personnalisées dans une grille responsive et permet leur ajout multiple ou leur suppression. Les formats autorisés sont JPEG, PNG et WebP, avec une taille maximale de 10 Mo par fichier et 10 fichiers par envoi. Les suppressions passent par une confirmation accessible. Un clic sur l’image du produit ou sur une photo personnalisée ouvre un aperçu agrandi sans carrousel. Cet aperçu se ferme par sa croix, la touche Échap ou le voile, puis rend le focus à l’image déclencheuse.

Le retrait de l’exemplaire est isolé dans un panneau rouge en fin de page. Il exige une confirmation, bloque les doubles validations pendant la requête, puis renvoie vers la collection. Les erreurs d’action sont annoncées dans la page ou dans la confirmation concernée.

## 16. Éléments non figés en v0.2

Les éléments suivants nécessitent encore des écrans métier représentatifs avant d’être intégrés à la charte :

- graphiques, indicateurs agrégés et tableaux de bord analytiques ;
- formulaires métier complexes ;
- modales autres que les confirmations, résultats et consultations décrits en section 14.9, notifications temporaires flottantes, infobulles et panneaux de détail latéraux ;
- badges de statut autres que les compteurs, statuts clients et statuts commandes documentés ;
- squelettes de chargement, chargement progressif des données et pages d’erreur système globales hors états de session décrits ;
- variantes de boutons autres que les actions publiques, l’action catalogue, les actions compactes et les boutons de modale documentés ;
- échelle complète des espacements, rayons, ombres et niveaux d’élévation ;
- règles officielles de protection et véritables variantes du logo, les libellés « Représentant » et « Client » n’étant pas des variantes ;
- traitement graphique commun du focus des boutons et liens publics.

Ces éléments ne doivent pas être déduits automatiquement des écrans existants. Leur conception devra prolonger les fondations de cette charte tout en privilégiant la lisibilité et l’efficacité des usages métier. La page client « Mes commandes », encore indisponible, ne constitue pas une référence visuelle.

## 17. Références d’implémentation

Les écrans de référence de la v0.2 sont :

- [`PortalChooserPage`](../src/pages/PortalChooserPage.tsx) ;
- [`LoginPage`](../src/pages/LoginPage.tsx) ;
- [`RegisterPage`](../src/pages/RegisterPage.tsx) ;
- [`AccountPendingScreen`](../src/components/auth/AccountPendingScreen.tsx), pour l’attente de validation d’inscription ;
- [`AdminPage`](../src/pages/AdminPage.tsx), pour les clients et les demandes d’inscription ;
- [`AdminOrdersPage`](../src/pages/AdminOrdersPage.tsx), pour les commandes ;
- [`ClientPage`](../src/pages/ClientPage.tsx), pour la collection client regroupée par produit.

Les composants métier de référence sont :

- [`BusinessLayout`](../src/components/business/BusinessLayout.tsx), [`AdminLayout`](../src/components/admin/AdminLayout.tsx), [`ClientLayout`](../src/components/client/ClientLayout.tsx), [`AdminSidebar`](../src/components/admin/AdminSidebar.tsx), [`ClientSidebar`](../src/components/client/ClientSidebar.tsx) et [`AdminPageHeader`](../src/components/admin/AdminPageHeader.tsx), pour le shell et l’en-tête ;
- [`BusinessSelect`](../src/components/business/BusinessSelect.tsx), pour les sélecteurs métier partagés ;
- [`ClientTabs`](../src/components/admin/ClientTabs.tsx) et [`OrderTabs`](../src/components/admin/OrderTabs.tsx), pour les onglets et compteurs ;
- [`AllClientsFilters`](../src/components/admin/AllClientsFilters.tsx) et [`OrdersFilters`](../src/components/admin/OrdersFilters.tsx), pour les filtres ;
- [`PendingRequestsNotice`](../src/components/admin/PendingRequestsNotice.tsx), [`PendingOrdersNotice`](../src/components/admin/PendingOrdersNotice.tsx) et [`InProgressOrdersNotice`](../src/components/admin/InProgressOrdersNotice.tsx), pour les bandeaux ;
- [`AllClientsTable`](../src/components/admin/AllClientsTable.tsx), [`RegistrationRequestsTable`](../src/components/admin/RegistrationRequestsTable.tsx) et [`OrdersTable`](../src/components/admin/OrdersTable.tsx), pour les données, badges, actions et états de tableau ;
- [`AdminDecisionDialog`](../src/components/admin/AdminDecisionDialog.tsx) et [`OrderTransitionDialog`](../src/components/admin/OrderTransitionDialog.tsx), pour les modales ;
- [`AllOrdersPanel`](../src/components/admin/AllOrdersPanel.tsx), pour la composition des commandes et les messages de résultat ;
- [`CatalogueAction`](../src/components/client/CatalogueAction.tsx), [`CollectionToolbar`](../src/components/client/CollectionToolbar.tsx) et [`CollectionResults`](../src/components/client/CollectionResults.tsx), pour la collection client.

Les états de session sont représentés dans [`RequireRole`](../src/auth/RequireRole.tsx). La présence d’un style CSS ou d’un composant non utilisé ne suffit pas à en faire une référence visuelle.

Les styles actuellement associés sont centralisés dans [`src/styles.css`](../src/styles.css). Toute future évolution de la charte devra vérifier la cohérence entre ce document, les composants partagés et leur rendu réel.
