# 旧スクリプト（P.py を exec していたもの）用の変数：PC P2 INFO D W R hira
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from fk import Pref, SHARED, REPO, hira
_P = Pref(sys.argv[1])
PC, P2, D = _P.code, _P.p2, _P.D
W = SHARED + '/'
R = REPO + '/'
INFO = dict(name=_P.name, kana=_P.kana, slug=_P.slug, wards=_P.wards)
