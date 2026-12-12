"""One boosting round on six seeds. 六粒种子的一轮树提升。

Run with Python, NumPy and XGBoost (checked with 3.1.3).
用安装好 NumPy 与 XGBoost 的 Python 运行，本例用 3.1.3 验证。
"""
import json
from math import isclose

import numpy as np
import xgboost as xgb

p = np.array([0.2, 0.8, 0.6, 0.1, 0.4, 0.9])
X = np.arange(1, 7).reshape(-1, 1)
d = xgb.DMatrix(X, label=[1, 1, 1, 0, 0, 0],
                base_margin=np.log(p / (1-p)))
params = dict(objective="binary:logistic", tree_method="exact",
              max_depth=1, eta=1, min_child_weight=0, nthread=1)

print("XGBoost", xgb.__version__)
for lam, cut, left, right, gain in [
    (0, 5.5, 0.9/0.89, -10, 0.9**2 / 2 * (1/0.09 + 1/0.89)),
    (1, 3.5, 1.4/1.56, -1.4/1.42, 1.4**2 / 2 * (1/1.56 + 1/1.42))
]:
    model = xgb.train(dict(params, reg_lambda=lam), d, num_boost_round=1)
    print("lambda =", lam)
    print(model.get_dump(with_stats=True)[0])
    root = json.loads(model.get_dump(dump_format="json", with_stats=True)[0])
    assert root["split_condition"] == cut
    assert isclose(root["gain"], 2*gain, rel_tol=1e-5)
    for child, expected in zip(root["children"], [left, right]):
        assert isclose(child["leaf"], expected, rel_tol=1e-5)

# Restore the minimum Hessian threshold. 恢复最小曲率和的门槛。
params["min_child_weight"] = 1
model = xgb.train(params, d, num_boost_round=1)
print("min_child_weight = 1")
print(model.get_dump(with_stats=True)[0])
assert "leaf" in json.loads(model.get_dump(dump_format="json")[0])
