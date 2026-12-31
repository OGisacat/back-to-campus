# 来访统计

来访人数按浏览器去重。同一浏览器在首次进校后的 30 分钟内重复打开，累计人次只增加一次。过了这段时间再次进校会增加人次，仍沿用原来的来访序号。切换设备或清除浏览器数据可能产生新序号。

返校榜只统计自愿登记的校友，与来访人数分开。不要用真实用户资料做测试。

从仓库根目录执行本地检查。

```sh
node --test tests/unit/visits-test.mjs tests/unit/roll-cache-test.mjs
python3 scripts/ops/visitors/test_arrivals.py
```
