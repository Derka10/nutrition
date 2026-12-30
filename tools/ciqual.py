"""Génère js/data/ciqual.js depuis la table CIQUAL (Anses).

Lit les codes utilisés dans js/data/aliments.js, demande les valeurs au site
officiel et écrit : code -> [nom CIQUAL, kcal, protéines, glucides, lipides, fibres],
pour 100 g. Usage : python tools/ciqual.py
"""
import json
import re
import urllib.request
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
CHAMPS = [
    'Energie, Règlement UE N° 1169/2011 (kcal',
    'Protéines, N x facteur de Jones',
    'Glucides (g',
    'Lipides (g',
    'Fibres alimentaires (g',
]


def nombre(texte):
    """Traces et valeurs sous le seuil de détection (« < 0,5 ») comptent pour 0."""
    if texte is None or texte in ('', '-'):
        return None
    if texte == 'traces' or texte.startswith('<'):
        return 0
    return float(texte.replace(',', '.'))


def main():
    source = (RACINE / 'js/data/aliments.js').read_text(encoding='utf-8')
    codes = sorted(set(re.findall(r"""A\((?:'[^']*'|"[^"]*"), '(\d+)'""", source)), key=int)
    requete = {'size': 1000, 'query': {'terms': {'code': codes}}}
    http = urllib.request.Request(
        'https://ciqual.anses.fr/esearch/aliments/_search',
        json.dumps(requete).encode(), {'Content-Type': 'application/json'})
    with urllib.request.urlopen(http, timeout=120) as r:
        trouves = [h['_source'] for h in json.load(r)['hits']['hits']]

    lignes = {}
    for a in trouves:
        valeurs = []
        for champ in CHAMPS:
            v = next((c['compoTeneur'] for c in a['compos'] if c['constNomFr'].startswith(champ)), None)
            valeurs.append(nombre(v))
        if None in valeurs:
            raise SystemExit(f"Valeur manquante : {a['code']} {a['nomFr']} {valeurs}")
        lignes[a['code']] = [a['nomFr'].strip(), *valeurs]
    manquants = set(codes) - set(lignes)
    if manquants:
        raise SystemExit(f'Codes introuvables : {manquants}')

    corps = '\n'.join(f"  '{c}': {json.dumps(lignes[c], ensure_ascii=False)}," for c in codes)
    (RACINE / 'js/data/ciqual.js').write_text(
        '// Fichier généré par tools/ciqual.py, ne pas modifier à la main.\n'
        '// Source : Anses, table de composition nutritionnelle des aliments Ciqual.\n'
        '// [nom, kcal, protéines, glucides, lipides, fibres] pour 100 g.\n'
        f'export const CIQUAL = {{\n{corps}\n}};\n', encoding='utf-8', newline='\n')
    print(f'{len(lignes)} aliments écrits')


if __name__ == '__main__':
    main()
