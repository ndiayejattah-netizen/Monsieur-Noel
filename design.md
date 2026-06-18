# Design System — Monsieur Noël

## Identity
Assistant administratif pour résidents d'hôtel social. Ton chaleureux, rassurant, professionnel.
Nom du bot : **Monsieur Noël** 🎅

## Colors
- Primary: `#1B4F72` (bleu foncé institutionnel, confiance)
- Primary light: `#2E86C1`
- Accent: `#F39C12` (ambre chaleureux)
- Success: `#27AE60`
- Error: `#E74C3C`
- Background: `#F4F6F8` (gris très clair)
- Surface: `#FFFFFF`
- Bot bubble: `#EAF2FF` (bleu très clair)
- User bubble: `#1B4F72` (bleu foncé, texte blanc)
- Text primary: `#1C2833`
- Text secondary: `#7F8C8D`
- Border: `#D5D8DC`

## Typography
- Font: **Poppins** (Google Fonts)
- Display: Poppins 700
- Body: Poppins 400/500
- Small/label: Poppins 400 0.875rem

## Layout
- Chat centré, max-width 800px
- Header fixe avec logo + nom du bot + sélecteur de langue
- Zone messages scrollable
- Barre de saisie fixe en bas avec bouton upload photo
- Sidebar admin (panel séparé `/admin`)

## Components
- Bulles bot : coin arrondi gauche plat, fond bleu clair, avatar bot à gauche
- Bulles user : coin arrondi droit plat, fond bleu foncé, texte blanc
- Typing indicator : 3 points animés
- Badge langue sélectionnée
- Cards pour les sujets rapides (CAF, Préfecture, etc.)
- Upload zone : drag & drop ou clic, preview miniature
- Bouton envoi : bleu avec icône flèche

## Motion
- Messages entrent avec fade + slide-up (100ms)
- Typing indicator pulse
- Upload preview apparaît avec scale
- Transitions de page smooth

## Admin Panel
- Fond dark sidebar (`#1B4F72`)
- Contenu clair
- Tableau de documents uploadés
- Upload zone prominent
