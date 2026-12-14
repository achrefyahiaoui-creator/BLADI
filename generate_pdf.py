import os
import subprocess
import sys

HTML_CONTENT = """<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<title>BLADI — Rapport d'Analyse Technique</title>
<style>
  @page {
    size: A4;
    margin: 18mm 15mm 18mm 15mm;
    @bottom-right {
      content: counter(page);
      font-size: 9pt;
      font-family: 'Segoe UI', sans-serif;
      color: #64748b;
    }
    @bottom-left {
      content: "BLADI — Rapport d'Analyse Technique (Béjaïa)";
      font-size: 8pt;
      font-family: 'Segoe UI', sans-serif;
      color: #94a3b8;
    }
  }

  *, *::before, *::after {
    box-sizing: border-box;
  }

  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
    color: #1e293b;
    line-height: 1.55;
    font-size: 10pt;
    margin: 0;
    padding: 0;
    background: #ffffff;
  }

  /* Cover Page */
  .cover-page {
    page-break-after: always;
    height: 100vh;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 35px 20px 20px 20px;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);
  }

  .cover-header {
    border-bottom: 2px solid #5c6b3a;
    padding-bottom: 15px;
  }

  .cover-badge {
    display: inline-block;
    background: #5c6b3a;
    color: #ffffff;
    font-size: 8pt;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    padding: 4px 10px;
    border-radius: 4px;
    margin-bottom: 12px;
  }

  .cover-tifinagh {
    font-size: 18pt;
    color: #5c6b3a;
    font-weight: 600;
    letter-spacing: 0.05em;
    margin-bottom: 4px;
  }

  .cover-title {
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 30pt;
    font-weight: 700;
    color: #0f172a;
    line-height: 1.15;
    margin: 0 0 8px 0;
  }

  .cover-subtitle {
    font-size: 13pt;
    color: #475569;
    font-weight: 400;
    margin: 0;
    line-height: 1.4;
  }

  .cover-body {
    margin: 30px 0;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    padding: 20px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.03);
  }

  .cover-body h3 {
    margin-top: 0;
    font-family: Georgia, serif;
    font-size: 12pt;
    color: #1e293b;
    border-bottom: 1px solid #f1f5f9;
    padding-bottom: 6px;
  }

  .cover-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 15px;
    font-size: 9pt;
  }

  .cover-grid div strong {
    color: #334155;
    display: block;
    font-size: 8pt;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    margin-bottom: 2px;
  }

  .cover-footer {
    border-top: 1px solid #e2e8f0;
    padding-top: 15px;
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    font-size: 8.5pt;
    color: #64748b;
  }

  /* Headings */
  h1 {
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 18pt;
    font-weight: 700;
    color: #0f172a;
    margin: 25px 0 12px 0;
    padding-bottom: 6px;
    border-bottom: 1.5px solid #5c6b3a;
    page-break-after: avoid;
  }

  h2 {
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 13pt;
    font-weight: 600;
    color: #1e293b;
    margin: 18px 0 8px 0;
    page-break-after: avoid;
  }

  h3 {
    font-size: 10.5pt;
    font-weight: 700;
    color: #334155;
    margin: 14px 0 6px 0;
    page-break-after: avoid;
  }

  p {
    margin: 0 0 9px 0;
    text-align: justify;
  }

  ul, ol {
    margin: 0 0 10px 0;
    padding-left: 20px;
  }

  li {
    margin-bottom: 4px;
  }

  .page-break {
    page-break-before: always;
  }

  /* Tables */
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 12px 0 16px 0;
    font-size: 8.5pt;
    page-break-inside: avoid;
  }

  th, td {
    padding: 7px 10px;
    text-align: left;
    border: 1px solid #cbd5e1;
    vertical-align: top;
  }

  th {
    background-color: #f1f5f9;
    color: #0f172a;
    font-weight: 700;
  }

  tr:nth-child(even) td {
    background-color: #f8fafc;
  }

  /* Callout boxes */
  .callout {
    padding: 10px 14px;
    border-radius: 5px;
    margin: 12px 0;
    font-size: 9pt;
    page-break-inside: avoid;
    border-left: 4px solid;
  }

  .callout-info {
    background: #f0fdf4;
    border-left-color: #5c6b3a;
    color: #166534;
  }

  .callout-warning {
    background: #fffbeb;
    border-left-color: #d97706;
    color: #92400e;
  }

  .callout-danger {
    background: #fef2f2;
    border-left-color: #dc2626;
    color: #991b1b;
  }

  .callout-slate {
    background: #f8fafc;
    border-left-color: #475569;
    color: #334155;
  }

  /* Code & Pre */
  code {
    font-family: 'Consolas', 'Courier New', monospace;
    font-size: 8.5pt;
    background: #f1f5f9;
    padding: 1px 4px;
    border-radius: 3px;
    color: #0f172a;
    border: 1px solid #e2e8f0;
  }

  pre {
    background: #0f172a;
    color: #f8fafc;
    padding: 10px 12px;
    border-radius: 5px;
    font-size: 8pt;
    font-family: 'Consolas', monospace;
    overflow-x: auto;
    margin: 10px 0;
    line-height: 1.4;
    page-break-inside: avoid;
  }

  pre code {
    background: transparent;
    border: none;
    padding: 0;
    color: inherit;
  }

  /* SVG Diagram Containers */
  .diagram-container {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    padding: 12px;
    margin: 14px 0;
    text-align: center;
    page-break-inside: avoid;
  }

  .diagram-caption {
    font-size: 8pt;
    color: #64748b;
    margin-top: 6px;
    font-style: italic;
  }

  .badge-tag {
    display: inline-block;
    padding: 2px 6px;
    border-radius: 3px;
    font-size: 7.5pt;
    font-weight: 700;
    text-transform: uppercase;
  }
  .badge-crit { background: #fee2e2; color: #991b1b; }
  .badge-high { background: #ffedd5; color: #9a3412; }
  .badge-med { background: #fef3c7; color: #92400e; }
  .badge-ok { background: #dcfce7; color: #166534; }

  /* Slide card for Part 9 */
  .slide-card {
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    background: #ffffff;
    margin-bottom: 12px;
    page-break-inside: avoid;
    box-shadow: 0 2px 4px rgba(0,0,0,0.02);
  }
  .slide-header {
    background: #f1f5f9;
    padding: 8px 12px;
    border-bottom: 1px solid #cbd5e1;
    display: flex;
    justify-content: space-between;
    font-weight: 700;
    font-size: 9pt;
  }
  .slide-content {
    padding: 10px 12px;
    font-size: 8.5pt;
  }
</style>
</head>
<body>

<!-- ================= COVER PAGE ================= -->
<div class="cover-page">
  <div class="cover-header">
    <div class="cover-badge">Projet Universitaire de Licence Informatique</div>
    <div class="cover-tifinagh">ⵜⴰⵎⵓⵔⵜ ⵉⵏⵓ — BLADI</div>
    <h1 class="cover-title">Rapport d'Analyse Technique & Guide de Soutenance</h1>
    <p class="cover-subtitle">Plateforme citoyenne et municipale de signalement, de suivi d'incidents et de recrutement pour la wilaya de Béjaïa</p>
  </div>

  <div class="cover-body">
    <h3>Fiche Technique de l'Audit</h3>
    <div class="cover-grid">
      <div>
        <strong>Application</strong>
        BLADI (Version 1.0.0 — Prototype Milestone 1)
      </div>
      <div>
        <strong>Périmètre Territorial</strong>
        Béjaïa (Wilaya 06) — 52 Communes
      </div>
      <div>
        <strong>Socle Frontend</strong>
        React 19.3.1 · Vite 8.3.4 · React Router v7 · Leaflet
      </div>
      <div>
        <strong>Socle Backend</strong>
        Supabase (PostgreSQL 15+ · PostgREST · Auth · Storage)
      </div>
      <div>
        <strong>Qualité & Conformité</strong>
        Audit statique ESLint (42 avertissements/erreurs) · Zéro test unitaire
      </div>
      <div>
        <strong>Équipe Projet</strong>
        Groupe d'étudiants « abmamn squad » (Licence 2 Informatique)
      </div>
    </div>
  </div>

  <div class="cover-footer">
    <div>
      <strong>Date du rapport :</strong> Octobre 2026<br>
      <strong>Statut du document :</strong> Rapport Technique Officiel d'Ingénierie & Guide de Présentation
    </div>
    <div style="text-align: right;">
      Université de Béjaïa<br>
      Département d'Informatique
    </div>
  </div>
</div>

<!-- ================= SOMMAIRE ================= -->
<div style="page-break-after: always; padding: 20px 0;">
  <h1 style="border-bottom: 2px solid #5c6b3a;">Sommaire Général du Rapport</h1>
  <table style="font-size: 9.5pt; margin-top: 20px;">
    <thead>
      <tr>
        <th style="width: 15%;">Section</th>
        <th>Titre & Périmètre Technique</th>
      </tr>
    </thead>
    <tbody>
      <tr><td><strong>PARTIE 1</strong></td><td><strong>Vue d'Ensemble du Projet :</strong> Contexte local de Béjaïa, problématique des services urbains, usagers cibles et navigation citoyenne/municipale.</td></tr>
      <tr><td><strong>PARTIE 2</strong></td><td><strong>Technologies & Architecture :</strong> Analyse de la pile (React 19, Vite, Leaflet, Supabase), flux de données et diagramme architectural complet.</td></tr>
      <tr><td><strong>PARTIE 3</strong></td><td><strong>Reconstruction du Processus de Développement :</strong> Décomposition logique étape par étape de la construction du prototype et détection de l'assistance par IA.</td></tr>
      <tr><td><strong>PARTIE 4</strong></td><td><strong>Analyse Détaillée Fonctionnalité par Fonctionnalité :</strong> Examen en profondeur de l'authentification, des actualités, des signalements cartographiés, des emplois et de la console municipale.</td></tr>
      <tr><td><strong>PARTIE 5</strong></td><td><strong>Base de Données & Sécurité :</strong> Schéma relationnel (ERD), politiques RLS, procédures stockées (RPC), verrous concurrents et analyse de vulnérabilités.</td></tr>
      <tr><td><strong>PARTIE 6</strong></td><td><strong>Tests, Qualité & Audit du Code :</strong> Analyse du linter (42 problèmes), tests unitaires inexistants, incohérences de code et matrice des risques hiérarchisée.</td></tr>
      <tr><td><strong>PARTIE 7</strong></td><td><strong>Limites & Pistes d'Amélioration :</strong> Diagnostic des bugs bloquants immédiats, des améliorations à court terme et des perspectives d'évolution.</td></tr>
      <tr><td><strong>PARTIE 8</strong></td><td><strong>Plan d'Action & Collaboration du Groupe :</strong> Méthodologie pratique en 5 étapes pour l'équipe étudiante et matrice de répartition des rôles.</td></tr>
      <tr><td><strong>PARTIE 9</strong></td><td><strong>Guide de Présentation Universitaire :</strong> Plan de soutenance en 10 diapositives calibrées, argumentaires oraux et stratégie de démonstration en direct.</td></tr>
      <tr><td><strong>CONCLUSION</strong></td><td><strong>Synthèse Générale :</strong> Bilan d'ingénierie et recommandations finales.</td></tr>
    </tbody>
  </table>
</div>

<!-- ================= PARTIE 1 ================= -->
<h1>PARTIE 1 — VUE D'ENSEMBLE DU PROJET</h1>

<h2>1.1 Problématique et Contexte Local</h2>
<p>
  La gestion de l'espace public dans la wilaya de Béjaïa (Algérie) fait face à des obstacles logistiques récurrents : voiries dégradées par le climat maritime et montagneux, ruptures sporadiques de canalisations d'eau potable, décharges sauvages d'ordures ménagères et pannes d'éclairage public. Traditionnellement, le traitement de ces doléances implique le déplacement physique du citoyen vers le siège de sa commune ou vers les délégations communales, entraînant lenteurs administratives, perte d'information et absence de traçabilité spatiale.
</p>
<p>
  Le projet <strong>BLADI</strong> (baptisé <em>« ⵜⴰⵎⵓⵔⵜ ⵉⵏⵓ »</em> en langue tamazight, traduisible par <em>« Mon pays / Ma commune »</em>) a été développé pour instaurer un pont numérique direct entre la population et l'administration communale de Béjaïa et des 52 communes de la wilaya.
</p>

<h2>1.2 Objectifs et Utilisateurs Cibles</h2>
<ul>
  <li><strong>Les Citoyens :</strong> résidents de la wilaya souhaitant consulter l'actualité municipale (travaux, coupures), postuler en un clic aux emplois temporaires communaux, et géolocaliser des anomalies avec photographies probantes.</li>
  <li><strong>Les Agents Municipaux :</strong> responsables des services techniques et administratifs disposant d'un guichet numérique pour instruire les signalements, attribuer des équipes d'intervention, diffuser les arrêtés officiels et recruter du personnel de terrain.</li>
</ul>

<h2>1.3 Dualité des Interfaces</h2>
<div class="callout callout-slate">
  <strong>Organisation des Espaces Applicatifs :</strong><br>
  L'application sépare rigoureusement la navigation publique citoyenne (route <code>/app</code>) et la console administrative (route <code>/municipal</code>). Le composant sentinelle <code>RequireMunicipal</code> dans <code>App.jsx</code> empêche tout citoyen ordinaire d'accéder à la console technique, tandis que <code>RequireCitizen</code> réoriente les employés municipaux vers leur espace métier.
</div>

<table>
  <thead>
    <tr>
      <th>Module</th>
      <th>Interface Citoyenne (<code>/app</code>)</th>
      <th>Interface Municipale (<code>/municipal</code>)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>Navigation</strong></td>
      <td>Barre inférieure flottante (News, Jobs, Reports) + Accès Profil en haut à droite.</td>
      <td>Barre latérale permanente (Dashboard, News, Reports, Job Offers, Enrollments).</td>
    </tr>
    <tr>
      <td><strong>Actualités</strong></td>
      <td>Consultation publique anonyme, carrousel photo, réactions J'aime / Je n'aime pas.</td>
      <td>Rédaction, téléversement de photographies, date d'expiration automatique (5 jours).</td>
    </tr>
    <tr>
      <td><strong>Signalements</strong></td>
      <td>Saisie avec vérification de profil complet, minimum 2 photos, carte Leaflet.</td>
      <td>Visualisation cartographique, examen des pièces d'identité, validation ou rejet motivé.</td>
    </tr>
    <tr>
      <td><strong>Emploi</strong></td>
      <td>Consultation des fiches de poste, pré-remplissage du téléphone du profil, inscription.</td>
      <td>Création de postes avec salaire journalier (DA), quota strict, liste des candidats.</td>
    </tr>
  </tbody>
</table>

<!-- ================= PARTIE 2 ================= -->
<div class="page-break"></div>
<h1>PARTIE 2 — TECHNOLOGIES ET ARCHITECTURE</h1>

<h2>2.1 Stack Technique Réelle et Justification des Choix</h2>
<p>
  L'analyse du code source confirme une architecture de type <strong>Jamstack / Single Page Application (SPA)</strong> connectée à un Backend-as-a-Service (BaaS) :
</p>
<ul>
  <li><strong>React 19 (19.3.1) :</strong> bibliothèque d'interface déclarative. L'application exploite l'ensemble des hooks fonctionnels standards (<code>useState</code>, <code>useEffect</code>, <code>useCallback</code>, <code>useMemo</code>, <code>useRef</code>) ainsi que le contexte React global pour la session.</li>
  <li><strong>Vite 8 (8.3.4) :</strong> outillage de compilation et serveur de développement ultra-réactif fondé sur ES Modules natifs.</li>
  <li><strong>React Router DOM v7 (7.18.4) :</strong> routage applicatif client avec routes imbriquées (<code>Outlet</code>) et gardes d'authentification.</li>
  <li><strong>Supabase JS (2.118.0) & PostgreSQL 15+ :</strong> socle backend fournissant l'authentification JWT, l'API relationnelle via PostgREST, l'exécution de procédures stockées sécurisées (RPC PL/pgSQL) et le stockage S3 privé.</li>
  <li><strong>Leaflet 1.9.4 & OpenStreetMap :</strong> cartographie libre sans dépendance à des clés d'API payantes (Google Maps).</li>
  <li><strong>Motion (14.6.0) & Lucide React (1.61.0) :</strong> micro-animations soignées et iconographie SVG cohérente.</li>
  <li><strong>Design System en CSS Pur (Tokens) :</strong> architecture CSS sans surcouche lourde (pas de Tailwind ni de Bootstrap). Les fichiers <code>tokens.css</code> et <code>base.css</code> confèrent une esthétique inspirée de la presse écrite (polices <em>Source Serif 4</em> et <em>Inter</em>).</li>
</ul>

<h2>2.2 Diagramme Architectural du Système</h2>
<div class="diagram-container">
  <svg viewBox="0 0 700 240" style="width: 100%; max-height: 220px; font-family: sans-serif;">
    <!-- Client Layer -->
    <rect x="20" y="20" width="200" height="200" rx="8" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.5"/>
    <text x="120" y="42" font-size="11" font-weight="bold" text-anchor="middle" fill="#0f172a">CLIENT BROWSER (SPA)</text>
    <rect x="35" y="55" width="170" height="32" rx="4" fill="#ffffff" stroke="#cbd5e1"/>
    <text x="120" y="75" font-size="9" text-anchor="middle" fill="#1e293b">React 19 + Vite 8</text>
    <rect x="35" y="95" width="170" height="32" rx="4" fill="#ffffff" stroke="#cbd5e1"/>
    <text x="120" y="115" font-size="9" text-anchor="middle" fill="#1e293b">React Router v7 + useAuth</text>
    <rect x="35" y="135" width="170" height="32" rx="4" fill="#ffffff" stroke="#cbd5e1"/>
    <text x="120" y="155" font-size="9" text-anchor="middle" fill="#1e293b">Leaflet OSM (MapPicker)</text>
    <rect x="35" y="175" width="170" height="32" rx="4" fill="#ffffff" stroke="#cbd5e1"/>
    <text x="120" y="195" font-size="9" text-anchor="middle" fill="#1e293b">Design Tokens CSS</text>

    <!-- Arrows -->
    <path d="M 220 75 L 300 75" stroke="#5c6b3a" stroke-width="2" marker-end="url(#arrow)"/>
    <text x="260" y="68" font-size="7.5" text-anchor="middle" fill="#5c6b3a">HTTPS / JWT</text>
    <path d="M 220 150 L 300 150" stroke="#0284c7" stroke-width="2" marker-end="url(#arrow)"/>
    <text x="260" y="143" font-size="7.5" text-anchor="middle" fill="#0284c7">Tuiles PNG</text>

    <!-- External OSM -->
    <rect x="300" y="125" width="130" height="50" rx="6" fill="#e0f2fe" stroke="#38bdf8" stroke-width="1.5"/>
    <text x="365" y="147" font-size="9" font-weight="bold" text-anchor="middle" fill="#0369a1">OpenStreetMap</text>
    <text x="365" y="162" font-size="7.5" text-anchor="middle" fill="#0369a1">Serveurs de tuiles CDN</text>

    <!-- Supabase Platform -->
    <rect x="460" y="20" width="220" height="200" rx="8" fill="#f0fdf4" stroke="#86efac" stroke-width="1.5"/>
    <text x="570" y="42" font-size="11" font-weight="bold" text-anchor="middle" fill="#166534">SUPABASE CLOUD (BaaS)</text>
    <rect x="475" y="55" width="190" height="28" rx="4" fill="#ffffff" stroke="#bbf7d0"/>
    <text x="570" y="73" font-size="8.5" text-anchor="middle" fill="#15803d">Supabase Auth (Gestion Sessions)</text>
    <rect x="475" y="90" width="190" height="28" rx="4" fill="#ffffff" stroke="#bbf7d0"/>
    <text x="570" y="108" font-size="8.5" text-anchor="middle" fill="#15803d">PostgREST API + RLS Policies</text>
    <rect x="475" y="125" width="190" height="28" rx="4" fill="#ffffff" stroke="#bbf7d0"/>
    <text x="570" y="143" font-size="8.5" text-anchor="middle" fill="#15803d">PostgreSQL 15 (Triggers & RPC)</text>
    <rect x="475" y="160" width="190" height="45" rx="4" fill="#ffffff" stroke="#bbf7d0"/>
    <text x="570" y="177" font-size="8.5" font-weight="bold" text-anchor="middle" fill="#15803d">Supabase Storage</text>
    <text x="570" y="193" font-size="7" text-anchor="middle" fill="#475569">Buckets : report-photos, identity-docs...</text>

    <defs>
      <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 0 L 10 5 L 0 10 z" fill="#5c6b3a"/>
      </marker>
    </defs>
  </svg>
  <div class="diagram-caption">Figure 1 : Architecture logique des flux de données et communications client-serveur de BLADI.</div>
</div>

<!-- ================= PARTIE 3 ================= -->
<div class="page-break"></div>
<h1>PARTIE 3 — RECONSTRUCTION DU PROCESSUS DE DÉVELOPPEMENT</h1>

<h2>3.1 Méthodologie et Transparence sur l'Historique</h2>
<p>
  L'analyse forensique de l'espace de travail révèle l'absence complète de dossier de suivi de versions <code>.git</code>. Il est donc impossible d'extraire des journaux d'engagements (<em>commit logs</em>) horodatés. La chronologie présentée ci-dessous est une <strong>reconstruction logique</strong> rigoureuse déduite des interdépendances architecturales, des numérotations de scripts SQL et des annotations de code.
</p>
<div class="callout callout-warning">
  <strong>Diagnostic sur l'Assistance par Intelligence Artificielle :</strong><br>
  Le code montre des signatures incontestables de génération ou de refactorisation assistée par IA (patterns de templates Lovable/Claude, concision des commentaires d'instructions, fonction JS copiée par mégarde dans une balise CSS dans <code>MunicipalHome.jsx:188</code>, et URL de projet Supabase codée en dur). Cette utilisation est courante et légitime pour accélérer un prototype, mais doit être assumée en soutenance.
</div>

<h2>3.2 Décomposition Étape par Étape</h2>

<table>
  <thead>
    <tr>
      <th>Étape</th>
      <th>Objectif Technique</th>
      <th>Fichiers Clés</th>
      <th>Vérification & Dépendances</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>1. Initialisation & Tokens</strong></td>
      <td>Création du squelette Vite et du Design System éditorial.</td>
      <td><code>package.json</code>, <code>vite.config.js</code>, <code>tokens.css</code>, <code>base.css</code></td>
      <td>Build fonctionnel. Dépendance zéro.</td>
    </tr>
    <tr>
      <td><strong>2. Schéma Relationnel Initial</strong></td>
      <td>Création des tables SQL de base et activation systématique du RLS.</td>
      <td><code>supabase/migrations/001_init.sql</code></td>
      <td>Tables créées. Dépend de Supabase Auth.</td>
    </tr>
    <tr>
      <td><strong>3. Couche Auth & Gardes</strong></td>
      <td>Souscription à l'état de session Supabase et protection des routes.</td>
      <td><code>src/services/supabase.js</code>, <code>useAuth.jsx</code>, <code>App.jsx</code></td>
      <td>Contexte fonctionnel. Dépend des tables <code>profiles</code> et <code>user_roles</code>.</td>
    </tr>
    <tr>
      <td><strong>4. Coquilles de Navigation</strong></td>
      <td>Mise en page mobile avec barre flottante et console municipale.</td>
      <td><code>UserLayout.jsx</code>, <code>MunicipalLayout.jsx</code></td>
      <td>Interface fluide avec transitions Framer Motion.</td>
    </tr>
    <tr>
      <td><strong>5. Profil & Identité</strong></td>
      <td>Formulaire citoyen avec téléversement sécurisé de pièce d'identité.</td>
      <td><code>ProfilePage.jsx</code>, <code>004_profile_media.sql</code></td>
      <td><span class="badge-tag badge-crit">Bug</span> Colonne <code>phone_number</code> absente des migrations.</td>
    </tr>
    <tr>
      <td><strong>6. Actualités & Médias</strong></td>
      <td>Flux d'actualités avec carrousel multiphotos et réactions atomiques.</td>
      <td><code>NewsPage.jsx</code>, <code>002_news_photos.sql</code>, <code>003_news_post_photos.sql</code></td>
      <td><span class="badge-tag badge-crit">Bug</span> Fonction <code>get_active_news</code> absente de la migration.</td>
    </tr>
    <tr>
      <td><strong>7. Signalements & Carto</strong></td>
      <td>Formulaire de déclaration d'incidents avec photos et GPS.</td>
      <td><code>ReportsPage.jsx</code>, <code>MapPicker.jsx</code>, <code>MiniMap.jsx</code></td>
      <td><span class="badge-tag badge-high">Discordance</span> RPC appelée avec 5 arguments au lieu de 4.</td>
    </tr>
    <tr>
      <td><strong>8. Offres d'Emploi</strong></td>
      <td>Bourse municipale avec verrouillage transactionnel anti-dépassement.</td>
      <td><code>JobsPage.jsx</code>, RPC <code>enroll_in_job</code> (dans 001)</td>
      <td><span class="badge-tag badge-high">Discordance</span> RPC appelée sans argument de téléphone.</td>
    </tr>
    <tr>
      <td><strong>9. Extension 52 Communes</strong></td>
      <td>Couverture territoriale étendue à toute la wilaya de Béjaïa.</td>
      <td><code>006_commune.sql</code>, <code>CommuneInput.jsx</code>, <code>config.js</code></td>
      <td><span class="badge-tag badge-med">Incomplet</span> <code>commune</code> manquant dans <code>user_roles</code>.</td>
    </tr>
    <tr>
      <td><strong>10. Console Municipale</strong></td>
      <td>Tableaux de bord d'instruction, modération et recrutement.</td>
      <td>Dossier <code>src/pages/municipal/</code></td>
      <td><span class="badge-tag badge-crit">Blocage</span> Écran "No commune assigned" si <code>user_roles</code> incomplet.</td>
    </tr>
  </tbody>
</table>

<!-- ================= PARTIE 4 ================= -->
<div class="page-break"></div>
<h1>PARTIE 4 — ANALYSE DÉTAILLÉE DES FONCTIONNALITÉS</h1>

<h2>4.1 Authentification, Session et Gestion des Rôles</h2>
<p>
  Le composant <code>AuthPage.jsx</code> orchestre l'accès. Lors de la création d'un compte (<code>mode === 'signup'</code>), Supabase Auth instancie l'utilisateur dans <code>auth.users</code>. Le déclencheur SQL <code>handle_new_user()</code> intercepte cet événement et insère automatiquement une ligne correspondante dans <code>public.profiles</code> et attribue le rôle par défaut <code>'citizen'</code> dans <code>public.user_roles</code>.
</p>
<p>
  La fonction <code>request_account_deletion()</code> implémente un mécanisme conforme aux exigences de conservation légale des archives communales : plutôt qu'une suppression physique violente qui détruirait l'historique des incidents de voirie, elle remplace le nom par <em>« Deleted »</em>, le prénom par <em>« User »</em> et purge les pièces d'identité privées.
</p>

<h2>4.2 Module Actualités et Carrousel Multimédia</h2>
<p>
  Le flux de nouvelles dans <code>NewsPage.jsx</code> interroge la vue <code>news_posts_with_cover</code> (migration 003). Lorsqu'un citoyen clique sur une annonce, un dialogue modal affiche le carrousel complet des photographies ordonnées par le champ <code>position</code>.
</p>
<p>
  <strong>Système de Réactions Optimistes :</strong> La fonction <code>applyReaction()</code> modifie immédiatement le compteur local (incrémentation/décrémentation visuelle) avant d'émettre la requête <code>upsert</code> ou <code>delete</code> sur <code>news_reactions</code>. En cas d'erreur réseau, l'état initial est restauré par un mécanisme de rollback applicatif.
</p>

<h2>4.3 Déclaration et Suivi de Signalements Urbains</h2>
<p>
  Ce module constitue le cœur opérationnel de BLADI. Il impose des règles strictes de recevabilité :
</p>
<ul>
  <li><strong>Condition préalable de profil :</strong> Le citoyen doit avoir renseigné son identité légale. Le trigger <code>refresh_profile_completed()</code> valide la présence du nom, prénom, date de naissance, et de la photo de pièce d'identité.</li>
  <li><strong>Preuve par l'image :</strong> Un minimum de 2 photographies et un maximum de 6 photographies (≤ 5 Mo, formats JPEG/PNG/WebP) est requis. Le client téléverse les fichiers sous <code>{userId}/{uuid}.{ext}</code> dans le bucket privé <code>report-photos</code> avant de soumettre les métadonnées.</li>
  <li><strong>Localisation Leaflet :</strong> Le composant <code>MapPicker.jsx</code> permet à l'usager de pointer précisément la coordonnée (latitude, longitude) sur fond OpenStreetMap.</li>
  <li><strong>Tolérance aux pannes (<code>useDraft</code>) :</strong> Tout texte ou coordonnée saisis sont stockés dans le <code>localStorage</code> du navigateur pour éviter toute perte en cas de rechargement accidentel.</li>
</ul>

<h2>4.4 Offres d'Emploi Municipal et Gestion de la Concurrence</h2>
<p>
  Pour pourvoir des missions ponctuelles (agents de voirie, agents de recensement), la commune publie des offres avec un plafond d'inscriptions (<code>max_enrollments</code>).
</p>
<p>
  <strong>Garantie Transactionnelle Anti-Dépassement :</strong> Si 10 citoyens postulent simultanément pour une seule place restante, une simple vérification côté client conduirait à un sur-recrutement. BLADI résout ce problème au niveau de la base de données via la RPC <code>enroll_in_job</code> (migration <code>001_init.sql:306</code>) :
</p>
<pre><code>-- Verrouillage pessimiste de la ligne pour sérialiser les candidatures concurrentes
SELECT * INTO v_offer FROM public.job_offers WHERE id = p_job_id FOR UPDATE;
IF v_count >= v_offer.max_enrollments THEN
    UPDATE public.job_offers SET capacity_reached_at = now() WHERE id = p_job_id;
    RETURN jsonb_build_object('ok', false, 'reason', 'capacity');
END IF;</code></pre>

<h2>4.5 Console Municipale de Modération et Pilotage</h2>
<p>
  Accessible via <code>/municipal</code>, la console affiche le tableau de bord <code>MunicipalHome.jsx</code> synthétisant le volume d'incidents non traités. Sur <code>MunicipalReports.jsx</code>, l'agent technique examine chaque incident, observe l'emplacement sur <code>MiniMap.jsx</code>, consulte la pièce d'identité du déclarant, et bascule l'état (en saisissant obligatoirement un motif explicatif en cas de rejet).
</p>

<!-- ================= PARTIE 5 ================= -->
<div class="page-break"></div>
<h1>PARTIE 5 — BASE DE DONNÉES ET SÉCURITÉ</h1>

<h2>5.1 Schéma Entité-Association Consolidé</h2>
<div class="diagram-container">
  <svg viewBox="0 0 700 280" style="width: 100%; max-height: 260px; font-family: monospace;">
    <!-- Profiles -->
    <rect x="20" y="20" width="190" height="110" rx="4" fill="#ffffff" stroke="#334155" stroke-width="1.2"/>
    <rect x="20" y="20" width="190" height="22" fill="#e2e8f0"/>
    <text x="28" y="35" font-size="9" font-weight="bold" fill="#0f172a">TABLE: profiles</text>
    <text x="28" y="55" font-size="7.5" fill="#334155">PK id (uuid -> auth.users)</text>
    <text x="28" y="70" font-size="7.5" fill="#334155">first_name / last_name (text)</text>
    <text x="28" y="85" font-size="7.5" fill="#334155">phone_number (text) [MANQUANT]</text>
    <text x="28" y="100" font-size="7.5" fill="#334155">profile_completed (bool)</text>
    <text x="28" y="115" font-size="7.5" fill="#334155">avatar_path (text)</text>

    <!-- Reports -->
    <rect x="250" y="20" width="190" height="120" rx="4" fill="#ffffff" stroke="#334155" stroke-width="1.2"/>
    <rect x="250" y="20" width="190" height="22" fill="#e2e8f0"/>
    <text x="258" y="35" font-size="9" font-weight="bold" fill="#0f172a">TABLE: reports</text>
    <text x="258" y="55" font-size="7.5" fill="#334155">PK id (uuid)</text>
    <text x="258" y="70" font-size="7.5" fill="#334155">FK user_id (uuid -> auth.users)</text>
    <text x="258" y="85" font-size="7.5" fill="#334155">description (text)</text>
    <text x="258" y="100" font-size="7.5" fill="#334155">latitude / longitude (float)</text>
    <text x="258" y="115" font-size="7.5" fill="#334155">commune (text) [AJOUT 006]</text>
    <text x="258" y="130" font-size="7.5" fill="#334155">status (pending|resolved|rejected)</text>

    <!-- Report Photos -->
    <rect x="480" y="20" width="190" height="80" rx="4" fill="#ffffff" stroke="#334155" stroke-width="1.2"/>
    <rect x="480" y="20" width="190" height="22" fill="#e2e8f0"/>
    <text x="488" y="35" font-size="9" font-weight="bold" fill="#0f172a">TABLE: report_photos</text>
    <text x="488" y="55" font-size="7.5" fill="#334155">PK id (uuid)</text>
    <text x="488" y="70" font-size="7.5" fill="#334155">FK report_id (uuid -> reports)</text>
    <text x="488" y="85" font-size="7.5" fill="#334155">storage_path (text)</text>

    <!-- Relations -->
    <line x1="210" y1="55" x2="250" y2="55" stroke="#64748b" stroke-width="1.5" stroke-dasharray="3,3"/>
    <line x1="440" y1="55" x2="480" y2="55" stroke="#64748b" stroke-width="1.5"/>

    <!-- Job Offers -->
    <rect x="250" y="160" width="190" height="110" rx="4" fill="#ffffff" stroke="#334155" stroke-width="1.2"/>
    <rect x="250" y="160" width="190" height="22" fill="#e2e8f0"/>
    <text x="258" y="175" font-size="9" font-weight="bold" fill="#0f172a">TABLE: job_offers</text>
    <text x="258" y="195" font-size="7.5" fill="#334155">PK id (uuid)</text>
    <text x="258" y="210" font-size="7.5" fill="#334155">title / workplace (text)</text>
    <text x="258" y="225" font-size="7.5" fill="#334155">max_enrollments (int)</text>
    <text x="258" y="240" font-size="7.5" fill="#334155">capacity_reached_at (timestamptz)</text>
    <text x="258" y="255" font-size="7.5" fill="#334155">status (open|closed|expired)</text>

    <!-- Job Enrollments -->
    <rect x="480" y="160" width="190" height="95" rx="4" fill="#ffffff" stroke="#334155" stroke-width="1.2"/>
    <rect x="480" y="160" width="190" height="22" fill="#e2e8f0"/>
    <text x="488" y="175" font-size="9" font-weight="bold" fill="#0f172a">TABLE: job_enrollments</text>
    <text x="488" y="195" font-size="7.5" fill="#334155">PK id (uuid)</text>
    <text x="488" y="210" font-size="7.5" fill="#334155">FK job_offer_id (uuid)</text>
    <text x="488" y="225" font-size="7.5" fill="#334155">FK user_id (uuid)</text>
    <text x="488" y="240" font-size="7.5" fill="#334155">phone_number (text)</text>

    <!-- Relation Jobs -->
    <line x1="440" y1="195" x2="480" y2="195" stroke="#64748b" stroke-width="1.5"/>

    <!-- Roles -->
    <rect x="20" y="160" width="190" height="75" rx="4" fill="#ffffff" stroke="#334155" stroke-width="1.2"/>
    <rect x="20" y="160" width="190" height="22" fill="#e2e8f0"/>
    <text x="28" y="175" font-size="9" font-weight="bold" fill="#0f172a">TABLE: user_roles</text>
    <text x="28" y="195" font-size="7.5" fill="#334155">PK user_id (uuid)</text>
    <text x="28" y="210" font-size="7.5" fill="#334155">role (citizen | municipal)</text>
    <text x="28" y="225" font-size="7.5" fill="#334155">commune (text) [REQUIS DANS CODE]</text>
  </svg>
  <div class="diagram-caption">Figure 2 : Modèle conceptuel des données relationnelles PostgreSQL du projet BLADI.</div>
</div>

<h2>5.2 Sécurité RLS et Évaluation des Risques</h2>
<p>
  Toutes les tables applicatives possèdent l'instruction <code>ALTER TABLE ... ENABLE ROW LEVEL SECURITY</code>.
</p>
<ul>
  <li><strong>Points Forts Constatés :</strong>
    <ul>
      <li>Cloisonnement strict des données privées (<code>private_identities</code>) : un citoyen ne peut sous aucun prétexte lire la carte d'identité d'un autre résident.</li>
      <li>Impossibilité de s'auto-attribuer le rôle municipal : aucune règle <code>INSERT</code> ou <code>UPDATE</code> n'existe sur <code>user_roles</code>. Seule une commande SQL directe exécutée par le super-administrateur permet de promouvoir un compte.</li>
    </ul>
  </li>
  <li><strong>Vulnérabilités et Lacunes Détectées :</strong>
    <ul>
      <li><strong>Absence de règle RLS INSERT sur <code>news_posts</code> :</strong> Dans <code>001_init.sql:430</code>, la table des actualités ne permet l'insertion à personne via le client. Le formulaire municipal échouera systématiquement.</li>
      <li><strong>Validation MIME contournable :</strong> La vérification des formats d'images (JPEG/PNG) est uniquement appliquée côté navigateur. Un attaquant muni d'un token JWT valide pourrait envoyer un fichier exécutable renommé dans le bucket de stockage.</li>
      <li><strong>Projet Supabase codé en dur :</strong> La chaîne <code>zoyktfpvuqhkjruaelac.supabase.co</code> présente dans <code>photoCache.js</code> et <code>ProfilePage.jsx</code> crée un couplage fort risqué en cas de changement de serveur.</li>
    </ul>
  </li>
</ul>

<!-- ================= PARTIE 6 ================= -->
<div class="page-break"></div>
<h1>PARTIE 6 — TESTS, QUALITÉ ET AUDIT DU CODE</h1>

<h2>6.1 Bilan de l'Audit de Qualité</h2>
<p>
  L'inspection systématique du code produit les conclusions suivantes :
</p>
<ul>
  <li><strong>Tests Automatisés :</strong> <strong>0 test unitaire, 0 test d'intégration</strong>. Aucune suite de test (Jest, Vitest, Cypress) n'est configurée dans <code>package.json</code>.</li>
  <li><strong>Build de Production :</strong> Exécuté avec succès via <code>npm run build</code> en 2.02 secondes. Génère un avertissement sur l'image d'arrière-plan <code>/bejaia-map.png</code> manquante et produit un fichier JS monolithique lourd de <strong>920 Ko</strong>.</li>
  <li><strong>Rapport ESLint :</strong> L'exécution de <code>npm run lint</code> retourne <strong>42 problèmes (39 erreurs et 3 avertissements)</strong>, principalement liés à la règle React 19 interdisant les appels <code>setState</code> synchrones dans les effets <code>useEffect</code>.</li>
</ul>

<h2>6.2 Matrice des Risques et Anomalies Recensées</h2>

<table>
  <thead>
    <tr>
      <th style="width: 12%;">Niveau</th>
      <th style="width: 25%;">Composant / Fichier</th>
      <th>Description Détaillée & Impact Opérationnel</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><span class="badge-tag badge-crit">CRITIQUE</span></td>
      <td><code>supabase/migrations/</code></td>
      <td><strong>Migration 005 manquante :</strong> Le champ <code>profiles.phone_number</code> n'est déclaré dans aucun script SQL. L'enregistrement du profil plante sur toute nouvelle base de données.</td>
    </tr>
    <tr>
      <td><span class="badge-tag badge-crit">CRITIQUE</span></td>
      <td><code>NewsPage.jsx</code> & <code>ReportsPage.jsx</code></td>
      <td><strong>RPCs fantômes :</strong> Les fonctions <code>get_active_news</code>, <code>get_public_reports</code> et <code>get_my_reports</code> sont appelées par le frontend mais absentes des migrations SQL versionnées.</td>
    </tr>
    <tr>
      <td><span class="badge-tag badge-high">ÉLEVÉ</span></td>
      <td><code>001_init.sql</code> / <code>MunicipalNews.jsx</code></td>
      <td><strong>RLS INSERT absent sur <code>news_posts</code> :</strong> Impossible pour un compte municipal de publier une annonce officielle via l'interface web.</td>
    </tr>
    <tr>
      <td><span class="badge-tag badge-high">ÉLEVÉ</span></td>
      <td><code>UserLayout.jsx:61</code></td>
      <td><strong>Table <code>notifications</code> inexistante :</strong> Requête exécutée à chaque connexion citoyenne qui génère une erreur SQL <code>42P01</code> en console.</td>
    </tr>
    <tr>
      <td><span class="badge-tag badge-med">MOYEN</span></td>
      <td><code>MunicipalReports.jsx:11</code></td>
      <td><strong>Violation de contrainte CHECK :</strong> Les statuts <code>in_progress</code> et <code>in_work</code> manipulés par l'interface sont rejetés par la base de données (qui n'admet que <code>pending</code>, <code>resolved</code>, <code>rejected</code>).</td>
    </tr>
    <tr>
      <td><span class="badge-tag badge-med">MOYEN</span></td>
      <td><code>photoCache.js:13</code></td>
      <td><strong>URL Supabase codée en dur :</strong> Risque d'incompatibilité et d'erreurs 404 lors du basculement vers une autre instance de base de données.</td>
    </tr>
    <tr>
      <td><span class="badge-tag badge-ok">MINEUR</span></td>
      <td><code>MunicipalHome.jsx:188</code></td>
      <td><strong>Artefact de code :</strong> Fonction JavaScript <code>formatDate</code> dupliquée par mégarde dans le bloc CSS <code>&lt;style&gt;</code>.</td>
    </tr>
  </tbody>
</table>

<!-- ================= PARTIE 7 ================= -->
<div class="page-break"></div>
<h1>PARTIE 7 — LIMITES ET PISTES D'AMÉLIORATION</h1>

<h2>7.1 Limites Actuelles du Prototype</h2>
<ul>
  <li>Périmètre géographique restreint à la wilaya 06 (liste statique des 52 communes codée en dur dans <code>src/config.js</code>).</li>
  <li>Bundle JavaScript volumineux (920 Ko) faute de découpage dynamique (<em>code splitting</em> avec <code>React.lazy</code>).</li>
  <li>Nécessité d'une connectivité réseau constante : impossible de consigner un signalement en zone blanche de montagne sans réseau 3G/4G.</li>
</ul>

<h2>7.2 Plan de Corrections Immédiates Recommandées</h2>
<ol>
  <li><strong>Rétablir la migration 005 :</strong> Créer le fichier <code>supabase/migrations/005_phone_and_enrollment.sql</code> avec l'instruction <code>ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone_number text;</code>.</li>
  <li><strong>Archiver les RPCs existantes :</strong> Exporter depuis l'instance distante Supabase la définition de <code>get_active_news</code>, <code>get_public_reports</code> et <code>get_my_reports</code> vers un script <code>007_missing_rpcs.sql</code>.</li>
  <li><strong>Corriger les politiques RLS des actualités :</strong> Ajouter la politique d'insertion municipale :
    <pre><code>CREATE POLICY news_municipal_insert ON public.news_posts FOR INSERT WITH CHECK (public.is_municipal());</code></pre>
  </li>
  <li><strong>Remplacer les URLs codées en dur :</strong> Remplacer les références directes à <code>zoyktfpvuqhkjruaelac</code> par la variable d'environnement <code>import.meta.env.VITE_SUPABASE_URL</code>.</li>
  <li><strong>Nettoyer la fonction JS dans le style :</strong> Supprimer la déclaration <code>formatDate</code> de la balise <code>&lt;style&gt;</code> dans <code>MunicipalHome.jsx</code>.</li>
</ol>

<h2>7.3 Perspectives d'Évolution Future</h2>
<ul>
  <li><strong>Authentification SMS locale :</strong> Remplacement de l'email par une validation par SMS via les opérateurs locaux (Mobilis, Djezzy, Ooredoo).</li>
  <li><strong>Mode Hors-Ligne (PWA) :</strong> Intégration d'un Service Worker permettant de capturer les photos et coordonnées d'un nid-de-poule hors connexion et de synchroniser au retour du réseau.</li>
  <li><strong>Cartographie Thermique :</strong> Vue cartographique agrégeant les signalements sous forme de carte de chaleur pour guider les investissements de voirie de la wilaya.</li>
</ul>

<!-- ================= PARTIE 8 ================= -->
<div class="page-break"></div>
<h1>PARTIE 8 — PLAN D'ACTION ET COLLABORATION DU GROUPE</h1>

<p>
  Afin de valoriser ce travail pour la soutenance sans réécrire inutilement le code fonctionnel, l'équipe (« abmman squad ») doit organiser son intervention autour d'un cycle de collaboration en 5 phases :
</p>

<h2>8.1 Workflow Méthodologique pour l'Équipe Étudiante</h2>
<ol>
  <li><strong>Phase 1 — Initialisation du Dépôt Git :</strong> Créer le dépôt local via <code>git init</code>, vérifier l'exclusion de <code>.env.local</code> dans <code>.gitignore</code>, effectuer le premier commit officiel de l'équipe et héberger le projet sur GitHub ou GitLab.</li>
  <li><strong>Phase 2 — Session de Relecture Commune :</strong> Réunir le groupe pour parcourir le présent rapport et s'assurer que chaque membre maîtrise l'architecture et les choix techniques.</li>
  <li><strong>Phase 3 — Résolution des Bugs de Base de Données :</strong> Mettre en œuvre les 5 correctifs prioritaires de la Partie 7 afin que le projet puisse être déployé de zéro sur une base Supabase fraîche sans aucune erreur.</li>
  <li><strong>Phase 4 — Campagne de Recette & Qualification :</strong> Dérouler manuellement l'ensemble du plan de test (inscription, profil, signalement avec 2 photos, postulation avec numéro de téléphone, modération municipale).</li>
  <li><strong>Phase 5 — Répétition Générale de la Soutenance :</strong> S'entraîner à la prise de parole selon le plan de présentation en 10 diapositives ci-après.</li>
</ol>

<h2>8.2 Matrice de Responsabilités au Sein du Groupe</h2>
<table>
  <thead>
    <tr>
      <th style="width: 25%;">Membre / Profil</th>
      <th style="width: 35%;">Responsabilité Technique</th>
      <th>Livrables d'Évaluation Attendus</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>Étudiant 1 : Lead Backend & Données</strong></td>
      <td>Gestion PostgreSQL, migrations SQL consolidées, RLS et procédures RPC.</td>
      <td>Dossier de migrations SQL intègre et reproductible, schéma de base de données documenté.</td>
    </tr>
    <tr>
      <td><strong>Étudiant 2 : Développeur Frontend Citoyen</strong></td>
      <td>Espace citoyen (<code>NewsPage</code>, <code>ReportsPage</code>, <code>ProfilePage</code>), CSS Tokens.</td>
      <td>Résolution des erreurs ESLint, fluidité mobile et persistance des brouillons via <code>useDraft</code>.</td>
    </tr>
    <tr>
      <td><strong>Étudiant 3 : Développeur Métier Municipal</strong></td>
      <td>Console administrative (<code>MunicipalReports</code>, <code>Jobs</code>, <code>Enrollments</code>).</td>
      <td>Cloisonnement opérationnel par commune et cycle de vie complet de modération d'incident.</td>
    </tr>
    <tr>
      <td><strong>Étudiant 4 : Spécialiste Carto, QA & Démo</strong></td>
      <td>Intégration Leaflet, gestion du stockage médias, plan de test et préparation démo.</td>
      <td>Cahier de tests manuels exécuté, correction de l'image de carte et conduite du live demo.</td>
    </tr>
  </tbody>
</table>

<!-- ================= PARTIE 9 ================= -->
<div class="page-break"></div>
<h1>PARTIE 9 — GUIDE DE PRÉSENTATION UNIVERSITAIRE</h1>

<p>
  Ce guide structure la soutenance académique en <strong>10 diapositives calibrées</strong> pour une présentation de 15 à 20 minutes devant les enseignants évaluateurs.
</p>

<div class="slide-card">
  <div class="slide-header"><span>Diapositive 1 : Titre & Introduction de l'Équipe</span><span>Durée : 1 min</span></div>
  <div class="slide-content">
    <strong>Contenu :</strong> Nom du projet (BLADI), slogan bilingue (Tamazight <em>ⵜⴰⵎⵓⵔⵜ ⵉⵏⵓ</em> / Français), noms des étudiants de l'équipe « abmman squad », cursus (Licence 2 Informatique, Université de Béjaïa).<br>
    <strong>Visuels :</strong> Logo BLADI, capture de l'en-tête de l'application.<br>
    <strong>Argument clé :</strong> Présenter le projet comme une contribution informatique concrète à la modernisation du service public de proximité en Algérie.
  </div>
</div>

<div class="slide-card">
  <div class="slide-header"><span>Diapositive 2 : Problématique Locale & Besoins Usagers</span><span>Durée : 2 min</span></div>
  <div class="slide-content">
    <strong>Contenu :</strong> Fractures de communication entre administrés et services techniques à Béjaïa ; lenteurs des signalements papier ; opacité sur l'avancement des réparations.<br>
    <strong>Visuels :</strong> Tableau comparatif <em>« Avant (signalement physique en mairie, délais) »</em> vs <em>« Avec BLADI (signalement géolocalisé en 30 secondes) »</em>.
  </div>
</div>

<div class="slide-card">
  <div class="slide-header"><span>Diapositive 3 : Architecture Technique Globale</span><span>Durée : 2 min</span></div>
  <div class="slide-content">
    <strong>Contenu :</strong> Justification du choix de la SPA React 19 + Vite pour la réactivité mobile, couplée au Backend-as-a-Service Supabase et au moteur cartographique libre Leaflet.<br>
    <strong>Visuels :</strong> Le diagramme architectural SVG (Figure 1 du présent rapport).
  </div>
</div>

<div class="slide-card">
  <div class="slide-header"><span>Diapositive 4 : Schéma Relationnel & Sécurité des Données</span><span>Durée : 2 min</span></div>
  <div class="slide-content">
    <strong>Contenu :</strong> Conception de la base PostgreSQL : cloisonnement RLS (Row Level Security), confidentialité absolue des pièces d'identité et anonymisation des comptes à la suppression.<br>
    <strong>Visuels :</strong> Diagramme Entité-Association (Figure 2) et extrait d'une politique RLS.
  </div>
</div>

<div class="slide-card">
  <div class="slide-header"><span>Diapositive 5 : Focus Métier 1 — Le Signalement Géolocalisé</span><span>Durée : 2 min</span></div>
  <div class="slide-content">
    <strong>Contenu :</strong> Explication du flux de dépôt : vérification stricte du profil, minimum de 2 photos, pointage GPS sur Leaflet et fonction transactionnelle <code>create_report_with_photos</code>.<br>
    <strong>Visuels :</strong> Capture du composant <code>MapPicker.jsx</code> et aperçu du stockage d'images.
  </div>
</div>

<div class="slide-card">
  <div class="slide-header"><span>Diapositive 6 : Focus Métier 2 — Gestion de la Concurrence SQL</span><span>Durée : 2 min</span></div>
  <div class="slide-content">
    <strong>Contenu :</strong> La bourse de l'emploi communal : démonstration de la gestion des accès concurrents via le verrou pessimiste <code>SELECT ... FOR UPDATE</code> de la RPC <code>enroll_in_job</code>.<br>
    <strong>Visuels :</strong> Extrait de code PL/pgSQL illustrant le verrouillage transactionnel.<br>
    <strong>Argument clé :</strong> Mettre en valeur la rigueur algorithmique en base de données, point très apprécié des jurys informatiques.
  </div>
</div>

<div class="slide-card">
  <div class="slide-header"><span>Diapositive 7 : La Console Municipale & Cycle de Modération</span><span>Durée : 2 min</span></div>
  <div class="slide-content">
    <strong>Contenu :</strong> Présentation de l'espace réservé aux agents : tableau de bord statistique, examen cartographique des signalements, prise de décision et motif de rejet.<br>
    <strong>Visuels :</strong> Capture d'écran du tableau de bord <code>MunicipalHome.jsx</code>.
  </div>
</div>

<div class="slide-card">
  <div class="slide-header"><span>Diapositive 8 : Audit Qualité, Limites & Transparence</span><span>Durée : 2 min</span></div>
  <div class="slide-content">
    <strong>Contenu :</strong> Présentation honnête de l'audit technique : analyse du linter (42 problèmes), identification des migrations SQL manquantes et absence initiale de tests unitaires.<br>
    <strong>Visuels :</strong> Tableau récapitulatif de la matrice des risques techniques.<br>
    <strong>Argument clé :</strong> Démontrer la maturité de l'équipe capable d'analyser lucidement les faiblesses d'un prototype pour le rendre industriel.
  </div>
</div>

<div class="slide-card">
  <div class="slide-header"><span>Diapositive 9 : Perspectives & Feuille de Route</span><span>Durée : 1 min</span></div>
  <div class="slide-content">
    <strong>Contenu :</strong> Évolutions prévues : notifications push in-app, mode PWA hors-ligne pour zones montagneuses de Kabylie, extension multi-wilayas.<br>
    <strong>Visuels :</strong> Frise chronologique d'évolution fonctionnelle.
  </div>
</div>

<div class="slide-card">
  <div class="slide-header"><span>Diapositive 10 : Conclusion & Démonstration en Direct</span><span>Durée : 3-4 min</span></div>
  <div class="slide-content">
    <strong>Déroulement de la démonstration en live :</strong><br>
    1. Navigation anonyme sur les actualités de Béjaïa et test de la réaction J'aime.<br>
    2. Connexion sur un compte citoyen et dépôt d'un incident de voirie avec photos et positionnement GPS.<br>
    3. Bascule sur la console municipale pour constater l'apparition immédiate de l'incident et validation de son statut.
  </div>
</div>

<!-- ================= CONCLUSION ================= -->
<div class="page-break"></div>
<h1>CONCLUSION GÉNÉRALE</h1>
<p>
  Le prototype <strong>BLADI</strong> représente une réalisation technique solide, originale et particulièrement adaptée au contexte des collectivités territoriales algériennes. L'adoption d'un design éditorial sobre et lisible, le couplage efficace entre React 19 et Supabase, et l'intégration cartographique Leaflet sans surcoût d'API constituent des choix d'ingénierie pertinents.
</p>
<p>
  Les faiblesses mises en évidence par notre audit — principalement des décalages d'intégration entre les fichiers de migration SQL et les appels du frontend, ainsi qu'une couverture de tests à construire — sont caractéristiques d'une première itération de développement rapide.
</p>
<p>
  Grâce aux diagnostics rigoureux, aux correctifs SQL identifiés et au plan de soutenance formalisés dans ce rapport, le groupe d'étudiants dispose de tous les leviers pour consolider son prototype, démontrer sa maîtrise de la chaîne de développement full-stack et réussir pleinement son évaluation universitaire.
</p>

</body>
</html>
"""

def generate_pdf():
    script_dir = os.path.dirname(os.path.abspath(__file__))
    html_file = os.path.join(script_dir, "BLADI_Rapport_Technique.html")
    pdf_file = os.path.join(script_dir, "BLADI_Rapport_Technique.pdf")

    if not os.path.exists(html_file):
        print(f"[1/3] Creation du fichier HTML dans : {html_file}")
        with open(html_file, "w", encoding="utf-8") as f:
            f.write(HTML_CONTENT)
    else:
        print(f"[1/3] Utilisation du fichier HTML existant modifie : {html_file}")

    edge_paths = [
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"
    ]

    browser_bin = None
    for p in edge_paths:
        if os.path.exists(p):
            browser_bin = p
            break

    if not browser_bin:
        print("Erreur : Aucun navigateur compatible (Edge / Chrome) n'a ete trouve.")
        sys.exit(1)

    print(f"[2/3] Navigateur detecte : {browser_bin}")
    url = "file:///" + html_file.replace("\\", "/")

    cmd = [
        browser_bin,
        "--headless=new",
        "--disable-gpu",
        "--no-pdf-header-footer",
        f"--print-to-pdf={pdf_file}",
        url
    ]

    print(f"[3/3] Compilation en cours vers : {pdf_file}")
    res = subprocess.run(cmd, capture_output=True, text=True)
    
    if os.path.exists(pdf_file) and os.path.getsize(pdf_file) > 1000:
        size_kb = os.path.getsize(pdf_file) / 1024
        print(f"SUCCESS : Le rapport PDF a ete genere avec succes ({size_kb:.1f} Ko) !")
        print(f"Chemin absolu : {pdf_file}")
    else:
        print("ECHEC de la generation du PDF.")
        print("Stdout :", res.stdout)
        print("Stderr :", res.stderr)
        sys.exit(1)

if __name__ == "__main__":
    generate_pdf()
