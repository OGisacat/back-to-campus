# 本地检查

请使用模拟数据验证功能。不要在仓库里保存账号信息、凭据或调试日志。

从项目根目录执行以下命令。Python 测试使用 `cryptography`。

```sh
npm run build
node --test tests/unit/wechat-test.mjs tests/unit/wechat-menu-test.mjs
python3 scripts/ops/wechat-egress/test_connection.py
```
