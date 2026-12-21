# package.json（1県ぶんのサイト用データ一式）と index.html の定数の対応表
# 種類: id = 局IDがキーの辞書（その県の局IDぶんを差し替え） / idset = 局IDの集合 / word = 語がキー、足すだけ（全国共通）
ID_OBJ = {           # pkg キー: index.html の定数
    'near': 'NEAR', 'own': 'OWN_DESC', 'kw': 'MOTIF_KW', 'why': 'WHY', 'crop': 'IMG_CROP',
    'read_off': 'READ_OFF', 'read_adr': 'READ_ADR', 'cp': 'MOTIF_CP', 'kyuin': 'KYUIN',
}
ID_SET = {
    'famous': 'FAMOUS', 'henkei': 'HENKEI', 'rename': 'DATE_RENAME', 'unknown': 'DATE_UNKNOWN',
    'rito': 'RITO', 'yurai': 'YURAI',
}
PER_PREF_JS = {'islands': 'ISLANDS', 'isl_main': 'ISL_MAIN', 'fit_box': 'FIT_BOX'}   # {県コード: …}
