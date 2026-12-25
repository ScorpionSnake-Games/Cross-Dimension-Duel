// js/aipick.js  走位选择表：角色 id → 实测胜率最高的走位。没写的用角色自己默认的
// 本轮只重测我们自制的角色（新·易辰、区区、67男孩、Verity、Michael Myers、西格玛男人），其余原版角色不动。
// 测法：13 种走位 × 8 张地图 × 所有对手 × 每种 3 局，取最高；随后按新走位重调血量，再复核。
// 新·易辰 → hitrun；区区 → flee；67男孩 → screen；Verity → flee；西格玛男人 → hitrun（10 局复核）。
// Michael Myers 的走位由 straightSeek 固定成直线追击，AI_PICK 对他无效，所以不加条目。
// 改了机制或数值后需要重跑。韩立仍不参与（他的 phase 走位是半血逃跑回血机制本身）。
const AI_PICK={
  jining:'stall', xiaoyan:'stall', tangsan:'bait', klein:'stall', linlei:'stall', fangli:'stall',
  qinmu:'screen', liqiye:'stall', shiyu:'stall', suming:'stall', fangyuan:'stall', drcell:'stall',
  menghao:'cautious', ningque:'stall', lindong:'stall', lihuowang:'kite', chenpingan:'stall', gaowen:'cautious',
  chenchangsheng:'center', zhangruochen:'stall', mofan:'stall', tengqingshan:'guard', zhangxiaofan:'guard', zhouyuan:'stall',
  duwei:'stall', linfeng:'stall', lusheng:'bait', yangjian:'kite', william:'center', yuanzu:'stall',
  wushi:'stall', huoyuhao:'stall', mengchuan:'stall',
  yichen2:'hitrun', ququ:'flee', boy67:'screen', verity:'flee', sigmaman:'hitrun'
};
