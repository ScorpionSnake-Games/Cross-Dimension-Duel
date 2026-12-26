// js/balance.js  平衡微调表：角色 id → 血量倍率（没写的就是 1）
// 用途：把 1v1 全对阵胜率尽量收进 45% 到 65%，不用为了平衡去改每个角色的技能数值。
// 来源：强度测试（每对 20 局）跑出胜率，低于 47% 的加血、高于 63% 的减血，重复 6 轮得到。
// 加了新角色或者改了机制之后，这张表需要重新跑一遍。
const BALANCE_HP={
  yuanzu:0.819, wushi:0.716, william:0.612, yangjian:0.856, hanxiao:0.835, mrwind:1.313,
  luangu:0.759, duncan:0.901, lindong:0.911, zhangyan:1.011, xiaoyan:0.98, mengchuan:0.937,
  myers:0.955, tengqingshan:0.982, chenchangsheng:0.982, klein:1.054, tianyan:0.982, drcell:1.045,
  fanxian:1.027, chufeng:1.141, xueying:1.16, xuqian:1.224, handong:1.224, jishi:1.213,
  xuqing:1.201, zhongyue:1.151, yichen:0.902, yichen2:1.1, shiyu:1.36, qinyu:1.213, lusheng:1.161,
  weihe:1.181, panyue:1.291, liyao:1.313, songshuhang:1.183, guchensha:1.256, baixiaochun:1.202,
  qinwentian:1.29, lichangshou:1.323, yefan:1.244, mengqi:1.222, liyue:1.179, fangli:1.296,
  menghao:1.318, chennan:1.241, suming:1.318, liqiye:1.6, fangping:1.26, linming:1.327,
  wanglin:1.317, zhangxiaofan:1.225, shihao:1.3, henren:1.358, huoyuhao:1.465, renxiaosu:1.355,
  fanghan:1.333, luli:1.368, lvshu:1.26, zhaoqianye:1.458, jiangnan:1.361, hanli:1.113,
  jining:1.122, huaishi:1.131, tangsan:1.104, lihuowang:1.151, muchen:1.17, gaowen:1.083,
  yien:1.093, zhouyuan:1.054, mofan:1.055, duwei:1.055, leilin:1.018, zhangruochen:1.054,
qinmu:1.036, linlei:1.055, ningque:1.073, chenpingan:1.092, fangyuan:0.94, zhengzha:1.153, qinyun:1.55, ququ:0.58, verity:1.53, michaelmyers:0.85, sigmaman:1.3 };
