// Who the champions are and what they say, English | Chinese. The rules of their abilities are in heroes*.js, kits.js, and sim.js.
// First line: name and title. P: passive, Q W E R: abilities, each with a name and a description. Then the spoken lines.
// A key with more than one face (two forms, the steps of a combo: kits2.js) names the further ones with Q2, Q3 … in the same way.
import { SECOND } from './tales2.js';
const FIRST = {
ada: `Ilva Starling | 伊尔娃·星椋 | the Starcaller | 唤星者
P Afterlight | 余光 | After an ability, the next attack within five seconds deals extra magic damage. On a champion it also brings her next star two seconds closer. | 施放技能后，五秒内的下一次普攻附带额外魔法伤害；打中英雄时，下一颗星还会提前两秒到来。
Q Star Bolt | 星辉飞弹 | Two stars in store, three from the third rank. Each one is a bolt of starlight that damages and slows the first enemy hit. | 存有两颗星，三级起三颗。每颗化作一道星光，伤害并减速命中的第一个敌人。
W Watching Eye | 凝视之眼 | An eye opens in the sky. After a short delay, everything under it is damaged and stunned. Every champion it catches gathers her a star. | 天空睁开一只眼睛，短暂延迟后，区域内的敌人受到伤害并被眩晕。每困住一名英雄，就为她集到一颗星。
E Star Step | 踏星 | Steps from one star to the next: blink to the target point. | 从一颗星踏到另一颗星：闪现到目标位置。
R Comet Lance | 彗星长枪 | Charges for a moment, then hurls a comet along a line across the whole map. It takes every star in store along: 10% more damage each. | 蓄力片刻，把一颗彗星沿直线掷过整张地图。存着的星全部随行，每颗让伤害提高 10%。
pick The stars are listening. What shall I tell them? | 星星正听着呢，要我替你说点什么？
move Follow the bright one. | 跟着最亮的那颗走。
move Is that a wish, or just a spark? | 那是愿望，还是只是火星？
fight Look up. | 抬头看。
fight Let me light the way. Through you. | 让我照亮前路，从你身上照过去。
ult Fall, comet! | 坠落吧，彗星！
kill Wish granted. | 愿望实现了。
kill One star fewer. | 天上少了一颗星。
death The sky… goes dark… | 天空……暗下来了……`,
overfit: `Sir Baldric | 鲍德里克爵士 | the Walking Vault | 行走的金库
P Tempered | 百炼 | Every hit from a champion hardens the steel: two armor and resistance each, up to twenty, for five seconds. Last hits and takedowns fill the vault: 2 maximum health each, 16 for a takedown, for good. | 每次被英雄击中都会让钢铁更硬：每次增加 2 点双抗，最多 20 点，持续五秒。补刀和击杀都会充实金库：每次补刀永久增加 2 点最大生命，击杀或助攻 16 点。
Q Vault Slam | 金库重砸 | Slams the ground in front, damaging and slowing everyone in a cone. The harder the steel, the harder the slam: up to 25% more. | 猛砸前方地面，伤害并减速扇形范围内的敌人。钢铁越硬砸得越重，最多提高 25%。
W Locked Gates | 重门深锁 | Locks every door for a moment: attacks and abilities bounce off him. Whoever struck is slowed, and the steel hardens. Point at a teammate to lock them in the vault instead: nothing can touch them while he stands still. | 短时间锁上每一道门：普攻和技能全部弹开；出手的敌人被减速，钢铁随之变硬。指向队友则把对方锁进金库：只要他站定不动，谁也碰不到那名队友。
E Battering Charge | 攻城冲撞 | Charges forward and stuns the first champion in the way. | 向前冲锋，眩晕撞到的第一个英雄。
R Sinkhole | 地陷 | The ground gives way under his weight: everyone nearby is pulled in, damaged, and stunned. | 地面被他压塌：附近的敌人全部被拉近、受伤并眩晕。
pick Nothing gets in. Nothing gets out. | 谁也进不来，谁也出不去。
move Heavy is the door that walks. | 会走路的门，自然沉。
move I counted every step. Twice. | 每一步我都数过，数了两遍。
fight Closing time! | 关门时间到！
fight Knock, knock. | 咚，咚。
ult Down you go, all of you! | 全都给我下去！
kill Locked away. | 锁进去了。
kill That is one more for the vault. | 金库又多一件收藏。
death Who… has the key… | 钥匙……在谁那儿……`,
nova: `Fen Dicewell | 芬·骰泉 | the Lucky Archer | 好运弓手
P Lucky Six | 幸运六点 | Six arrows in the quiver, then a short reload. The sixth is the lucky one: it deals double damage, and on a champion it puts a die back in her hand. | 箭袋里有六支箭，射完要短暂装填。第六支是幸运箭：造成双倍伤害，命中英雄时还让她收回一次掷骰。
Q Dice Throw | 天女散骰 | Two throws in store from the third rank. Each throws five dice that land at random around the target. Every die that lands on an enemy hurts. | 三级起可存两次。每次掷出五颗骰子，随机落在目标周围，砸中就造成伤害。
W Hot Streak | 手气正旺 | Fills the quiver at once. For five seconds she attacks much faster and moves faster. | 立刻装满箭袋。五秒内攻击速度大幅提高，移动也更快。
E Vanish | 溜之大吉 | Dashes and drops out of sight for a moment. The next attack deals bonus damage. | 冲刺并短暂隐身，下一次攻击造成额外伤害。
R Falling Stars | 流星连珠 | Stars strike one after another along a line. The farther out, the harder they hit, and the last three stun. | 流星沿直线依次落下，越远伤害越高，最后三颗会眩晕。
pick Heads I win, tails you lose. | 正面我赢，反面你输。
move Let us see where luck goes. | 看看运气往哪边走。
move I have a good feeling about this road. | 这条路，我有好预感。
fight Roll for it! | 掷骰子吧！
fight The odds are not on your side. | 胜算可不站在你那边。
ult Make a wish! | 快许个愿！
kill Jackpot. | 头奖。
kill Bad roll, friend. | 手气不好啊，朋友。
death Snake… eyes… | 两个……一点……`,
norma: `Nan Willow | 柳婆婆 | the Scalekeeper | 执秤人
P Even Hand | 一碗水端平 | The weakest teammate nearby slowly recovers missing health. An ability of one scale makes her next ability of the other scale 30% stronger. | 附近血量最低的队友缓慢回复生命。用过一边秤盘的技能后，另一边秤盘的下一个技能增强 30%。
Q Balance | 称量 | Scale of mending. Evens things out: teammates in the area gain health, enemies in it lose some. | 愈疗之秤。拉平差距：区域内队友回复生命，敌人受到少量伤害。
Q2 Heavy Hand | 重手 | Scale of harm. A weight drops on the spot: enemies are hurt and slowed, and those in the middle are held in place. | 惩戒之秤。一枚秤砣砸向目标点：伤害并减速敌人，正中心的敌人被定在原地。
W Shared Guard | 同担 | Scale of mending. Shields her and the teammate closest to the pointer and ties the two together for four seconds: the teammate recovers health, and 30% of the damage they take goes to her instead. | 愈疗之秤。为自己和离鼠标最近的队友加上护盾，并把两人连在一起四秒：队友持续回血，其受到伤害的 30% 由她承担。
W2 Counterweight | 砝码 | Scale of harm. Hangs a weight on an enemy champion for three seconds: it hurts them again and again, and each time the weakest teammate nearby recovers a little. If the tie holds to the end, they are held in place. | 惩戒之秤。给一名敌方英雄挂上砝码三秒：持续造成伤害，每次都让附近最虚弱的队友回复少量生命。连线撑到最后，对方会被定在原地。
E Tip the Scales | 倾秤 | Tips the scales between mending and harm: Q and W change. She and teammates nearby run faster for a moment. | 让秤在愈疗与惩戒之间倾斜：Q 和 W 随之改变。她和附近队友短暂加速。
R Circle of Calm | 静谧之环 | A calm field follows you for four seconds: teammates recover, enemies slow down. | 平静的力场跟随你四秒：队友回血，敌人减速。
pick Sit straight, dear. We are going to balance things. | 坐直了，孩子，咱们来把事情摆平。
move No need to rush. The scales can wait. | 别急，秤又不会跑。
move Did everyone eat? | 大家都吃过饭了吗？
fight Somebody needs a time-out. | 有人该去墙角站着了。
fight Behave yourself! | 给我规矩点！
ult Calm down, all of you! | 都给我冷静下来！
kill That is what you get. | 看吧，不听话。
kill Now we are even, dear. | 这下扯平了，孩子。
death Grandma needs a nap… | 婆婆要……打个盹……`,
entropy: `Count Umber | 安柏伯爵 | the Unraveler | 离析者
P Hunger for Chaos | 混乱之渴 | His abilities pull a thread loose from every enemy champion they cut, up to four. Each thread makes his damage to them 3% higher. A takedown cuts his remaining cooldowns in half and heals him a little. | 他的技能会从割到的敌方英雄身上抽出一根线，最多四根，每根让他对其造成的伤害提高 3%。每次击杀或助攻让剩余冷却减半，并回复少量生命。
Q Cross Cut | 交叉斩 | Two crossing cuts around him. They pull a thread, and they bite deeper into anyone below 40% health. | 在身边交叉斩击两次，抽出一根线，对生命低于 40% 的敌人伤害更高。
W Fade | 消散 | Dissolves into shadow: for a moment nothing can touch him, and he is unseen and faster for two seconds. His next attack hits harder, and his first blow pulls two threads. | 化作暗影：片刻之内任何东西都碰不到他，两秒内隐身并加速。下一次攻击更重，现身后的第一击抽出两根线。
E Shadow Walk | 影行 | Dashes through enemies, over walls, and cuts everyone on the way, pulling a thread from each champion. | 穿过敌人和墙体冲刺，割伤沿途所有人，并从每名英雄身上抽出一根线。
R Downfall | 陨落 | Appears behind the enemy champion closest to the target point and strikes. Every thread on them snaps: 12% more damage each. | 出现在离目标点最近的敌方英雄身后斩击。其身上的线全部崩断，每根让伤害提高 12%。
pick Order is only a phase. | 秩序只是一时的。
move Nobody can predict where I go. Not even me. | 没人猜得到我去哪，我自己也猜不到。
move The shadows are restless tonight. | 今晚的影子不太安分。
fight Surprise. | 惊喜。
fight Fall apart. | 散架吧。
ult Kneel! | 跪下！
kill Beautifully undone. | 拆得真漂亮。
kill You were so predictable. | 你太好猜了。
death Finally… silence… | 终于……安静了……`,
webb: `Spindle | 纺锤 | the Weaver Below | 地底织者
P Sticky Thread | 粘丝 | Attacks slow by 15% for a second. After five seconds out of a fight he goes under: unseen until an enemy champion or tower is within seven meters. His first bite from below strikes harder and slows more. | 普攻减速 15%，持续一秒。脱离战斗五秒后潜入地下：敌方英雄或防御塔进入七米内才会发现他。从地下发起的第一击伤害更高、减速更强。
Q Bite | 撕咬 | Bites everything in front and turns part of the damage into health. Enemies that are held in place or stunned are bitten 20% harder. | 撕咬前方所有敌人，把一部分伤害变成生命。被定住或眩晕的敌人多受 20% 伤害。
W Web | 铺网 | Two webs in store. A web lies hidden for a minute and springs on the first champion or beast that steps in: everyone in it is hurt, slowed, and held in place. | 可存两张网。网在地上隐藏一分钟，第一个踩进来的英雄或野怪会触发它：伤害、减速并定住网里的所有敌人。
E Threadleap | 丝线飞跃 | Leaps along a thread, over any wall. The landing hurts and slows. | 沿丝线跃过墙体，落地时造成伤害和减速。
R Broodswarm | 群蛛涌动 | Releases a swarm that follows him for five seconds and gnaws at every enemy nearby. The brood spins the enemy champion closest to the pointer into a cocoon: helpless, and dragged along with him for a moment. | 放出一群小蛛跟随他五秒，啃咬附近所有敌人。蛛群会把离鼠标最近的敌方英雄裹成茧：无法行动，并被他拖着走一小段时间。
pick Everything down here hangs by a thread. | 地底的一切，都悬在一根丝上。
move The thread leads this way. | 丝线通向这边。
move Mind the ceiling. | 小心头顶。
fight Found you. Hold still. | 找到你了，别动。
fight You are already in the web. | 你早就在网里了。
ult Dinner is served, children! | 孩子们，开饭了！
kill Wrapped and stored. | 裹好，存起来。
kill Crunchy. | 嘎嘣脆。
death The thread… snapped… | 丝……断了……`,
kernel: `General Popp | 爆爆将军 | the Corn Commander | 玉米统帅
P Hot Air | 热空气 | Every third ability pops a kernel soldier out of the pot. He leads two of them at most, and one more from levels 6, 11, and 16. | 每施放三个技能，锅里就蹦出一名玉米粒士兵。他最多带两名士兵，6、11、16 级时各多带一名。
Q Popcorn Mortar | 爆米花迫击炮 | A shell with a very long range. It takes a moment to land. Every soldier at his side fires a kernel along. | 射程极远的炮弹，需要一点时间落地。身边的每名士兵都会跟着打出一颗玉米粒。
W Butter Slick | 黄油地滑 | Hot butter covers the ground for four seconds. Nobody runs on butter. | 热黄油覆盖地面四秒，谁也别想在黄油上跑。
E Pop Jump | 爆裂弹跳 | Pops into the air and lands elsewhere. The blast stuns enemies left behind. | 嘭地弹上天，在别处落下，原地的爆炸会眩晕敌人。
R Overfull Pot | 爆满的锅 | Twelve shells rain on a wide area for two seconds, anywhere on the map. The farther away, the longer they fly. | 两秒内十二发炮弹覆盖一大片区域，可以打到地图上任何地方。距离越远，飞得越久。
pick General Popp, reporting with butter! | 爆爆将军，携黄油报到！
move Forward, before it gets cold! | 前进，趁热！
move I hear popping. Good. | 我听见爆裂声了，很好。
fight Heat them up! | 给他们加热！
fight Fire in the pot! | 锅里开火！
ult Lids off, everyone! | 全体，掀锅盖！
kill Extra crispy! | 外酥里脆！
kill That one popped. | 这颗爆了。
death I am… overcooked… | 我……烤糊了……`,
tess: `Tora Fold | 折虎·多拉 | the Origami Tiger | 折纸猛虎
P Sharp Folds | 锋利折痕 | Her attacks and abilities leave a fold on the enemy. The third fold cuts away 4% of their maximum health. | 她的普攻和技能都会在敌人身上留下一道折痕，第三道折痕会割去其最大生命的 4%。
Q Folded Claw | 折爪 | Tiger. A short pounce with both claws. | 虎形。双爪齐出，短距离扑击。
Q2 Crane Wave | 千鹤浪 | Crane. A wave of paper cranes that passes through everyone and slows them. | 鹤形。一群纸鹤掠过所有敌人并使其减速。
W Pinwheel | 纸风车 | Tiger. Spins for a second and a half and cuts everything around, while taking less damage. | 虎形。旋转一秒半，割伤周围敌人，同时受到的伤害减少。
W2 Wingbeat | 振翅 | Crane. One beat of her wings blows the enemies in front away and slows them. | 鹤形。双翼一振，把面前的敌人吹开并减速。
E Refold | 重折 | Folds into the other shape. The tiger fights up close and is tougher, and her first attack pounces. The crane strikes from afar, a little slower, and leaves on light feet. | 折成另一种形态。虎形近身作战、更加坚韧，第一次攻击会扑向敌人；鹤形远程攻击、出手稍慢，变形后脚步轻快。
R Unfolded Fury | 展开之怒 | Unfolds to giant size for eight seconds: more health, damage, and attack speed. | 展开成巨大的身形八秒：生命、伤害、攻速全面提升。
pick One sheet. A thousand folds. Zero mercy. | 一张纸，千道折，零留情。
move Light feet, sharp corners. | 脚步要轻，棱角要利。
move Do not crease me. | 别把我弄皱。
fight Paper beats you. | 布，赢你。
fight Mind the cut! | 小心割手！
ult Unfold! | 展开！
kill Neatly folded. | 折好了，整整齐齐。
kill Torn to pieces. | 撕碎了。
death I fold… | 我……弃牌……`,
rocky: `Brock Anvil | 布洛克·铁砧 | the Quarry Smith | 采石匠
P Bedrock | 基岩 | Below 35% health, all damage is reduced by a quarter. Every champion he slams into rock or throws with the ridge gives him a shield for three seconds. | 生命低于 35% 时，受到的伤害减少四分之一。每把一名英雄砸上岩壁或用山脊掀飞，就获得一层护盾，持续三秒。
Q Big Wrench | 大扳手 | Winds up for up to a second, then swings: the longer, the farther and harder. Press again to swing early. Every champion hit restores some health. A full swing knocks enemies back, and whoever hits rock is stunned. | 蓄力最多一秒后挥出：蓄得越久，打得越远越重；再按一次可提前挥出。每命中一个英雄回复一些生命。蓄满时击退敌人，撞上岩壁的会被眩晕。
W Stoneskin | 石肤 | Hardens: a shield, and much more armor for three seconds. | 全身硬化：获得护盾，三秒内双抗大幅提高。
E Rising Fist | 冲天拳 | Rushes in with a stone uppercut that stuns the first champion hit. | 冲上去一记石头上勾拳，眩晕命中的第一个英雄。
R Breaking Ridge | 裂地山脊 | Hits the ground so hard that a ridge breaks out in a line. Enemies on it are hurt and thrown into the air, and the ridge stays for three seconds as a wall nobody can walk through. | 重击地面，山脊沿直线拔地而起，伤害并击飞上面的敌人；山脊会留下三秒，谁也走不过去。
pick If it is broken, I hit it. If it is not, I hit it anyway. | 坏了的我敲敲，没坏的我也敲敲。
move Coming through! | 借过借过！
move Something needs fixing over there. | 那边有东西要修。
fight Hold still, I am fixing you. | 别动，我给你修修。
fight Bonk! | 哐！
ult Mind the step! | 小心台阶！
kill Solid work. | 活儿干得扎实。
kill Good as new. For me. | 焕然一新，我是说我。
death Back to… gravel… | 又成……碎石子了……`,
forest: `Old Thicket | 老林伯 | the Walking Grove | 行走的树林
P Regrowth | 再生 | Grows back 2% of maximum health per second after four seconds without a fight, or while his bark holds. Once every four minutes he does not die: he becomes a seed, and grows back at 30% health if the seed lasts four seconds. | 脱离战斗四秒后，或树皮护盾还在时，每秒回复 2% 最大生命。每四分钟一次，他不会死去，而是变成一颗种子；种子撑过四秒，就以 30% 生命重新长出来。
Q Grasping Roots | 缠根 | Roots break out and hold everyone there in place. A hedge of roots stays across the way for 2.5 seconds and catches every enemy who touches it, once. | 树根破土而出，禁锢那里的敌人。一道根篱横在路上 2.5 秒，碰到它的敌人都会被缠住一次。
W Barkskin | 树皮 | Grows thick bark: a shield, and splinters that hurt everyone close by. While the bark holds, Regrowth works in the middle of a fight. | 长出厚树皮：获得护盾，木刺扎伤身边的敌人。树皮没碎之前，战斗中也能“再生”。
E Timber Charge | 滚木冲撞 | Charges ahead, gains speed, and stuns the first champion hit. | 加速向前冲撞，眩晕撞到的第一个英雄。
R Living Grove | 活林 | A grove rises around you and keeps growing for five seconds, ring after ring. Its trees slow and hurt enemies and heal teammates. | 一片树林在身边拔地而起，五秒内一圈一圈向外生长；树木减速并伤害敌人，治疗队友。
pick I was a seed when this valley was a puddle. | 我还是颗种子的时候，这山谷只是个水坑。
move My roots are tired. | 我的根都走累了。
move Left branch, or right branch? | 走左枝，还是右枝？
fight Stay a while. | 留下来坐坐吧。
fight The trees remember you. | 树可都记得你。
ult Rise, all of you! | 全体，起立！
kill You will make good soil. | 你会是一捧好土。
kill Pruned. | 修剪完毕。
death Timber… | 倒树……小心……`,
hopper: `Hopper Thistle | 蹦蹦·蓟 | the Shear Hare | 剪刀野兔
P Lucky Foot | 幸运兔脚 | Runs on energy instead of mana. After every ability, the next attack within four seconds is a snip: it comes at once, leaps up to 2.5 meters to its target, and cuts deeper. Walks 12% faster outside of fights. | 用能量代替法力。每次施放技能后，四秒内的下一次普攻变成“咔嚓”：立刻出手，能扑向 2.5 米内的目标，伤害更高。脱离战斗时移动速度提高 12%。
Q Snip | 咔嚓 | Cuts everything in front. Weak targets, below 35% health, take half as much again. | 剪向前方所有敌人，对生命低于 35% 的目标伤害提高一半。
W Hop | 蹦跳 | Jumps over any wall and kicks up dust on landing. Two hops in store. | 跳过任何墙体，落地时扬起尘土，造成伤害和减速。可储存两次。
E Light Feet | 轻装上阵 | Runs faster, attacks faster, and shakes off slows for four seconds. | 四秒内移速和攻速提高，并解除减速。
R Final Cut | 终剪 | Leaps at an enemy champion with open shears. If the cut finishes them, the shears are ready again soon. | 张开剪刀扑向一名敌方英雄；如果直接击杀，很快就能再次使用。
pick Quick ears, quicker shears. | 耳朵快，剪刀更快。
move Hop hop, no time. | 蹦蹦，没空。
move Something smells like carrots. | 我闻到胡萝卜味了。
fight Snip snip! | 咔嚓咔嚓！
fight Just a little off the top. | 就剪短一点点。
ult Cut it out! | 统统剪掉！
kill Trimmed. | 修好了。
kill Too slow, no carrot. | 太慢了，没胡萝卜吃。
death My lucky foot… was the other one… | 幸运的……是另一只脚……`,
penny: `Penny Arbalest | 潘妮·弩弦 | the Longshot | 千步弩手
P Long Sight | 远见 | Attacks from more than six meters away deal 15% more damage. The crossbow holds five bolts: the fifth hits twice as hard, then she reloads for 1.5 seconds. | 在六米以外普攻，伤害提高 15%。弩匣装五支箭：第五支伤害翻倍，然后装填 1.5 秒。
Q Piercing Bolt | 穿云弩 | Aims for up to 1.2 seconds, then shoots: the longer, the farther and harder. Press again to shoot early. The bolt goes through everyone in its line. | 瞄准最多 1.2 秒后射出：瞄得越久，射得越远越重；再按一次可提前射出。弩箭贯穿直线上的所有敌人。
W Jaw Trap | 捕兽夹 | A steel trap snaps shut and holds whoever stands there. | 钢夹突然合上，夹住站在那里的敌人。
E Recoil | 后坐力 | Fires three bolts, lets the recoil throw her backwards, and reloads the crossbow at once. | 射出三支弩箭，借后坐力向后弹开，并立刻装满弩匣。
R One Shot | 一箭封喉 | Aims for almost a second, then shoots across the whole map. The bolt flies through troops and stops at the first champion. Missing health makes it worse. | 瞄准近一秒后射出横贯全图的一箭，穿过小兵，命中第一个英雄；对方损失的生命越多伤害越高。
pick I do not miss. I choose. | 我从不射偏，我只是在挑。
move Wind from the left. Good. | 左边来的风，很好。
move Stay out of my line. | 别挡我的线。
fight Hold that pose. | 就保持这个姿势。
fight Three hundred steps. Easy. | 三百步，小意思。
ult One shot. | 一箭。
kill Clean. | 干净利落。
kill You heard it too late. | 等你听见就晚了。
death I blinked… | 我……眨眼了……`,
dot: `Octavia Brine | 奥塔薇·咸潮 | the Harbor Gunner | 港口炮手
P Ink Mark | 墨痕 | Attacks, Ink Jet and Black Tide leave ink. The third layer bursts. Her cannons run on heat instead of mana: at full heat the keys lock for four seconds while she attacks 50% faster with burning shots. | 普攻、喷墨和黑潮都会留下墨迹，叠到第三层时爆开。她的炮不耗法力而是积累热量：热量满时技能锁定四秒，期间攻速提高 50%，炮弹附带灼烧。
Q Ink Jet | 喷墨 | A jet of ink that splashes on the first enemy, slows everyone around, and leaves a layer of ink on them. | 喷出墨水，在第一个敌人身上溅开，减速周围敌人并各留下一层墨迹。
W Eight Arms | 八臂齐射 | On and off. While on, all arms fire along: attacks are faster, hit harder and splash on enemies around the target, but every attack heats the cannons. | 可开关。开启时所有触手一起开火：攻速更快、伤害更高，并溅射目标周围的敌人，但每次攻击都会让炮管升温。
E Squirt | 喷射逃离 | Jets away and leaves a slippery puddle behind. | 喷射冲刺，在原地留下一摊滑腻的墨水。
R Black Tide | 黑潮 | A wave of ink rolls through everyone, hurts, stuns for a moment, and leaves a layer of ink. | 一道墨浪滚过所有敌人，造成伤害和短暂眩晕，并留下一层墨迹。
pick Eight arms. Eight good reasons to run. | 八只手，八个让你快跑的理由。
move Tide is turning. | 潮水在变向。
move Mind the wet deck. | 甲板湿，当心。
fight All arms, fire! | 全手，开火！
fight You need more color. | 你缺点颜色。
ult High tide! | 涨潮了！
kill Overboard! | 掉海里去了！
kill Sunk. | 击沉。
death Tell the harbor… to keep the light on… | 告诉港口……灯留着……`,
prior: `Archon Strix | 执灯者·鸮 | the Lantern Owl | 提灯猫头鹰
P Exposed | 照破 | Enemies hit by abilities, or standing in his lantern light, cannot hide and take 8% more damage from the whole team for three seconds. | 被技能命中或站在灯光里的敌人无法隐藏，三秒内受到全队的伤害提高 8%。
Q Lantern Ray | 灯芒 | After a blink, the lantern sends out a ray of light that hurts and slows. Its light stays on the ground for 2.5 seconds. | 灯笼一闪，射出一道光，造成伤害和减速；光会在地上留 2.5 秒。
W Warding Feather | 守护之羽 | Ties a feather to a teammate for four seconds: a new layer of shield every half second, and both of you move faster, as long as you stay within eleven meters. Aimed at yourself: one big shield and speed for you alone. | 把一根羽毛系在队友身上四秒：每半秒叠一层护盾，两人都加速，前提是相距不超过十一米。对自己施放：只给自己一个大护盾并加速。
E Night Glide | 夜翔 | Glides over walls without a sound. | 无声滑翔，越过墙体。
R Wings of Dawn | 黎明之翼 | Great wings of light open anywhere on the map. Teammates there are shielded at once; a second later enemies there are hurt and stunned. | 巨大的光翼可以在地图任意位置展开：那里的队友立刻获得护盾，一秒后区域内的敌人受伤并眩晕。
pick The night is long. I brought a light. | 长夜漫漫，我带了灯。
move I have seen this road before. In the dark. | 这条路我走过，摸黑走的。
move Quiet wings, open eyes. | 翅膀放轻，眼睛睁大。
fight There is nowhere to hide from the light. | 灯光之下，无处可藏。
fight Who? You. | 谁？就是你。
ult Dawn comes early! | 黎明提前到了！
kill Lights out. | 熄灯。
kill As wise as you were quick, I see. | 看来你的脑子和你的腿一样慢。
death The lamp… is out… | 灯……灭了……`,
cache: `Auntie Shelly | 雪莉大婶 | the Snail Innkeeper | 蜗牛客栈老板
P Inn Money | 房钱 | Earns one extra gold per second, and ten more from every teammate she takes into her shell. | 每秒额外获得 1 金币；每把一名队友收进壳里，再收 10 金币房钱。
Q Ribbon Catch | 彩带抓取 | Throws a ribbon. The first enemy it catches is pulled in and stunned. | 抛出彩带，把抓住的第一个敌人拉过来并眩晕。
W Safe House | 安全屋 | A shield for you. Aimed at a teammate, they get one too and are taken into the shell: for two seconds nothing can reach them, as long as you stand still beside them. | 为自己加上护盾。对队友施放时，对方也获得护盾并被收进壳里：两秒内谁也碰不到他，前提是你站在旁边不动。
E Slime Trail | 黏液轨迹 | For four seconds you leave a shiny trail wherever you go. Enemies stick to it, teammates slide faster. | 四秒内走到哪里就留下一道闪亮的黏液：敌人被粘住，队友滑得更快。
R Great Shell | 大壳子 | You pull into the shell for a second and a half: nothing can hurt you, and you can do nothing. Around you the shell opens into a dome for three seconds: teammates inside are shielded again and again, and enemies are slowed. | 你缩进壳里一秒半：谁也伤不到你，你也什么都做不了。同时蜗牛壳在身边展开成穹顶三秒：不断为里面的队友加护盾，并减速敌人。
pick I kept your room, dear. | 房间我给你留着呢，亲。
move Slow is smooth. Also, I am a snail. | 慢就是稳，再说我是蜗牛。
move Did I leave the soup on? | 我是不是忘了关汤？
fight Come here, you have not paid! | 过来，你还没付钱！
fight No shouting in my inn! | 在我客栈里不许大喊大叫！
ult Everybody into the shell! | 都躲进壳里来！
kill Checked out. | 退房了。
kill Mind the door on your way out. | 出去的时候当心门。
death Close up… for me… | 替我……打烊吧……`,
lemma: `Dame Ysolde | 伊索尔德夫人 | the Needle Duelist | 银针决斗家
P Elegance | 优雅 | Attacks on champions find openings, up to four for five seconds. Every ability makes attacks 25% faster for three seconds. | 普攻英雄会找出破绽，最多四个，持续五秒。每次施放技能，攻击速度提高 25%，持续三秒。
Q Quick Lunge | 疾刺 | A quick lunge. The point goes through everyone just ahead. Within three seconds the key answers once more. | 快速突刺，剑尖刺穿前方所有敌人。三秒内可以再按一次。
Q2 Remise | 追刺 | A second thrust. Every opening on a target adds 15% damage, and the thrust uses them up. | 紧接着再刺一剑。目标身上每个破绽使伤害提高 15%，并被这一剑用掉。
W Riposte | 回敬 | For one second every attack is turned aside, and the first ability too, which ends the stance. Each attacker within six meters is struck, stunned, and left with two openings. A riposte that lands gives back half of the cooldown. | 一秒内格挡所有普攻，也能挡下第一个技能（随后架势结束）。六米内的攻击者会受伤、眩晕，并露出两个破绽。格挡成功返还一半冷却。
E Double Step | 连步 | A dash, and a second one if it is used again within three seconds. | 冲刺一次，三秒内可以再用一次。
R Four Needles | 四方银针 | Four needles of light cross in one point. Whoever stands in the middle is hit by all of them, and every needle leaves an opening. | 四道光针在一点交汇，站在正中的敌人会全部吃满，每一针都留下一个破绽。
pick Shall we dance? I lead. | 跳支舞吗？我来领。
move Heel, toe, heel. | 脚跟，脚尖，脚跟。
move Posture, darling. | 注意仪态，亲爱的。
fight En garde! | 接招！
fight Your guard is open. Here. | 你的破绽，在这里。
ult Four points! | 四针齐下！
kill Touché. | 点到为止。
kill Do bow before you fall. | 倒下之前，先行礼。
death A poor… last dance… | 真是……糟糕的最后一舞……`,
bruno: `Bruno Boom | 布鲁诺·轰隆 | the Rocket Bear | 火箭熊
P Warming Up | 越打越热 | Every attack and every ability hit adds 3% attack damage for five seconds, up to 24%. At full warmth his attacks burn as well. | 每次普攻和技能命中都增加 3% 攻击力，持续五秒，最多 24%。叠满后普攻还会附带灼烧伤害。
Q Paw Combo | 熊掌连击 | A paw swipe. Every third one is wider and hits twice as hard. | 一记熊掌。每第三掌范围更大，伤害翻倍。
W Bear Roar | 熊吼 | A roar that pushes enemies away, slows them, and wraps the bear in a shield. | 一声怒吼震退并减速敌人，同时获得护盾。
E Rocket Rush | 火箭冲刺 | Lights the rocket and rushes ahead. The first champion in the way rides along on its nose: into a wall means a crash and a long stun, in the open a short one. | 点燃火箭向前猛冲，把撞到的第一个英雄顶在前面带走：撞上墙体会重重撞晕，在空地上只是短暂眩晕。
R Bear Fall | 熊从天降 | Rises on the rocket, out of everyone's reach, and comes down like a meteor. Everyone below is thrown into the air. | 乘火箭升空，升空时谁也碰不到他，再像流星一样砸下，击飞落点的所有敌人。
pick One bear. One rocket. What could go wrong? | 一头熊，一支火箭，能出什么事？
move Bear with me! | 跟着熊走！
move Rocket is warm. So am I. | 火箭热好了，我也是。
fight Round one! | 第一轮！
fight Big hug incoming! | 熊抱来啦！
ult Bear overhead! | 熊从天降！
kill Boom! | 轰！
kill Again, again! | 再来，再来！
death Time to… hibernate… | 该……冬眠了……`,
gan: `Mira Glass | 米拉·琉璃 | the Mirror Witch | 镜中女巫
P Reflected Power | 映照之力 | Ability hits on champions add five ability power for eight seconds, up to thirty. So does every blow that lands on her Glass Double. | 技能命中英雄时增加 5 点法术强度，持续八秒，最多 30 点；分身每挨一下打也算一次。
Q Mirror Shard | 镜片 | Throws a shard that breaks on the first enemy. Three splinters fly on to those behind. | 掷出镜片，在第一个敌人身上碎裂，三块碎片继续飞向后方。
W Glass Double | 琉璃分身 | Leaves a copy standing and slips out of sight. After three seconds, or when it is destroyed, the copy shatters and stuns. Until then the key answers once more. | 原地留下一个分身并隐身。三秒后或分身被打碎时，它会碎裂并眩晕周围敌人。在那之前可以再按一次。
W2 Other Side | 镜中换位 | Changes places with the Glass Double. | 与琉璃分身互换位置。
E Mirror Gate | 镜门 | Steps through one mirror and out of another. The first one bursts and slows. | 走进一面镜子，从另一面出来；原来的镜子爆裂并减速敌人。
R Hall of Mirrors | 镜廊 | Mirrors rise in a circle. Enemies inside are cut by their own reflections and slowed for three seconds, and enemy shots break on the mirrors. | 镜子围成一圈升起，三秒内圈中的敌人被自己的倒影割伤并减速，敌方的飞行物撞上镜子就会碎掉。
pick Which one of us is real? Do not answer. | 哪个才是真的我？别回答。
move I was never standing there. | 我从没站在那儿。
move Even my shadow is borrowed. | 连我的影子都是借来的。
fight Look closer. | 再看仔细点。
fight Seven years of bad luck. | 打碎镜子，倒霉七年。
ult See yourselves! | 看看你们自己！
kill Shattered. | 碎了。
kill Fooled. | 骗到了。
death Only… a reflection… | 不过是……倒影……`,
loop: `Vix Hoop | 薇克丝·金环 | the Ring Fox | 环舞狐
P Quick Hands | 手快 | Every attack brings all abilities back 0.4 seconds sooner, and every ring she catches half as much. | 每次普攻让所有技能冷却减少 0.4 秒，每接住一个飞回的环减少 0.2 秒。
Q Golden Hoop | 金环 | Throws the golden hoop through everyone. It hangs spinning at the end for up to 1.2 seconds, then returns, cutting and slowing on the way back. | 金环飞出贯穿所有敌人，在尽头旋转最多 1.2 秒后飞回，回程再割一次并减速。
Q2 Come Back | 收环 | Calls the hoop back at once, from wherever it is. | 立刻把金环召回，无论它在哪儿。
W Skipping Disc | 跳跳盘 | A disc that jumps from enemy to enemy up to five times, stronger with every jump. | 圆盘在敌人之间最多弹射五次，每弹一次伤害更高。
E Fox Roll | 狐狸打滚 | A quick roll. The next attack deals extra damage. | 翻滚一段距离，下一次攻击造成额外伤害。
R Ring Dance | 环舞 | Ten hoops fly out in every direction and all come back to her hand. | 十个金环向四面八方飞出，再全部飞回她手中。
pick Step right up! Watch the ring, not the fox. | 走过路过！看环，别看狐狸。
move Round and round we go. | 一圈又一圈。
move Been here. Stole that. | 来过，那个也顺走了。
fight It comes back, you know. | 它会飞回来的，你知道吧。
fight Catch! | 接着！
ult Everybody dance! | 都给我跳起来！
kill Same trick, every time. | 同一招，次次都灵。
kill Thank you, you were a lovely audience. | 谢谢，你是位好观众。
death Show is… over… | 演出……结束了……`,
luma: `Luma Tide | 露玛·潮汐 | the Deep-Sea Dreamer | 深海织梦者
P Afterglow | 余晖 | Every ability also heals the weakest teammate nearby a little and raises the tide for six seconds, up to four levels. Each level makes all her healing 10% stronger. | 每次施放技能，都会少量治疗附近血量最低的队友，并让潮水上涨一层，持续六秒，最多四层；每层使她的所有治疗增强 10%。
Q Dream Bubble | 梦泡 | A slow bubble. The first enemy it touches floats inside, helpless, for 1.2 seconds, and then sleeps on for up to a second, until something hurts them. | 缓慢飞行的气泡，碰到的第一个敌人会被困在里面漂浮 1.2 秒，随后再沉睡最多一秒，受到伤害就会醒来。
W Healing Ribbon | 愈疗丝带 | A ribbon of light that heals the teammate you aim at, and Luma for half as much. Aimed at herself, it heals her alone. | 光之丝带治疗你瞄准的队友，露玛自己回复一半；对自己施放则只治疗自己。
E Coral Fence | 珊瑚篱 | A wall of glowing arms for three seconds. Enemy shots end there, and enemies who touch it are slowed. | 持续三秒的发光触手墙，挡下敌方飞行物，碰到的敌人被减速。
R Bell of Light | 光之钟 | Opens into a giant bell of light. For two and a half seconds enemy abilities cannot touch the teammates inside, and they recover. Then the bell closes, and enemy champions still under it fall asleep. | 展开成巨大的光之水母，两秒半内里面的队友不受敌方技能影响，并持续回血；随后光钟合拢，仍在里面的敌方英雄会睡着。
pick Close your eyes. It is prettier down here. | 闭上眼睛，下面更美。
move Drifting… | 漂呀漂……
move The current knows the way. | 水流认得路。
fight Shh. Float. | 嘘，浮起来。
fight Do not pop it. | 别把它戳破。
ult Under the bell, everyone! | 大家都到钟下面来！
kill Sweet dreams. | 好梦。
kill Sleep with the fishes. They are nice. | 去和鱼一起睡吧，它们很友善。
death The light… is so far up… | 光……好远啊……`
};
export const TALES = { ...FIRST, ...SECOND };
// ---- Read the little texts above
const both = s => s.split('|').map(q => q.trim());
export function read(id) {
  const [head, ...rest] = TALES[id].trim().split('\n'), [name, zhName, title, zhTitle] = both(head), out = { name, title, zh: [[name, zhName], [title, zhTitle]], powers: {}, lines: {} };
  for (const row of rest) { const k = row.indexOf(' '), key = row.slice(0, k), p = both(row.slice(k + 1)); if (key.length === 1 || /^[QWER][2-9]$/.test(key)) { out.powers[key] = { name: p[0], text: p[2] }; out.zh.push([p[0], p[1]], [p[2], p[3]]); } else (out.lines[key] ||= []).push(p); }
  return out;
}
