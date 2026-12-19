export const templateCategories = ['全部', '动物', '食物', '抽象', '其他']

export const templateColors: Record<string, string> = {
  Y: '#FFCE35', R: '#D93645', W: '#FAFAF5', K: '#202127', O: '#F3793D',
  G: '#6CA854', P: '#E36CA9', B: '#A76E47', C: '#48BBB2', V: '#9567C0',
}

const designs = [
  {
    id: 'mochi-bunny', name: '草莓麻薯兔', category: '动物',
    art: [
      '..WW...WW..',
      '..WPW.WPW..',
      '..WPW.WPW..',
      '..WWWWWWW..',
      '.WWWWWWWWW.',
      'WWKWWWWWKWW',
      'WPWWKWWWWPW',
      'WWWWWWWWWWW',
      '.WWWRYRRWW.',
      '..WWRRRWW..',
      '....RRR....',
    ],
  },
  {
    id: 'sleepy-fox', name: '困困小狐狸', category: '动物',
    art: [
      '.O.......O.',
      '.OO.....OO.',
      '.OPOOOOPO..',
      'OOOOOOOOOOO',
      'OOOWOOOWOOO',
      'OOWWWOWWWOO',
      '.WKKWWWKKW.',
      '..WWWKWWW..',
      '...WWWWW...',
      '....OOO....',
    ],
  },
  {
    id: 'bubble-axolotl', name: '泡泡六角龙', category: '动物',
    art: [
      '.P.......P.',
      'P.P.....P.P',
      '.PPWWWWWPP.',
      'P.PWWWWWP.P',
      '..WWWWWWW..',
      '.WWKWWWKWW.',
      '.WPWWKWWPW.',
      '..WWWWWWW..',
      '...PPPPP...',
      '..PP...PP..',
    ],
  },
  {
    id: 'mint-frog', name: '薄荷小青蛙', category: '动物',
    art: [
      '..CC...CC..',
      '.CGGC.CGGC.',
      '.CGGCCCGGC.',
      'CCCCCCCCCCC',
      'CCKCCCCCKCC',
      'CPPCCKCCPPC',
      'CCCCCCCCCCC',
      '.CCCCCCCCC.',
      '..CC...CC..',
    ],
  },
  {
    id: 'peach-soda', name: '蜜桃汽水', category: '食物',
    art: [
      '........CC.',
      '.......CC..',
      '......CC...',
      '.WWWWWWWWW.',
      '.WPPPWPPPW.',
      '..PRPPPWP..',
      '..PPWPPPP..',
      '..PPRPRPP..',
      '...PPPPP...',
      '...WWWWW...',
    ],
  },
  {
    id: 'berry-cake', name: '莓莓奶油蛋糕', category: '食物',
    art: [
      '....G......',
      '...GRR.....',
      '...RYR.....',
      '..WWWWW....',
      '.WWWWWWWWW.',
      'WPPPWPPPWWW',
      'BBBBBBBBBBB',
      'BWWWWWWWWWB',
      'BPPPPPPPPPB',
      '.BBBBBBBBB.',
    ],
  },
  {
    id: 'star-cookie', name: '星星饼干', category: '食物',
    art: [
      '.....B.....',
      '....BYB....',
      '....BYB....',
      'BBBBYYYBBBB',
      '.BYYYYYYYB.',
      '..BYKYKYB..',
      '...YYYYY...',
      '..BYYKYYB..',
      '..BYB.BYB..',
      '..BB...BB..',
    ],
  },
  {
    id: 'jelly-pudding', name: '焦糖布丁', category: '食物',
    art: [
      '...BBBBB...',
      '..BBBBBBB..',
      '..OYYYYYO..',
      '.OYYYYYYYO.',
      '.OYKYYYKYO.',
      '.OYPYKYPYO.',
      'OYYYYYYYYYO',
      'OOOOOOOOOOO',
      '.CCCCCCCCC.',
      '..CCCCCCC..',
    ],
  },
  {
    id: 'saturn', name: '糖果小土星', category: '抽象',
    art: [
      '........Y..',
      '....VV...Y.',
      '...VPPVV...',
      '..VPPPPVV..',
      '.CVPPPPVVC.',
      'CCVVPPVCC..',
      '.CCCVCCVV..',
      '..VVVVVV...',
      '...VVVV....',
      '.Y.........',
    ],
  },
  {
    id: 'checker-heart', name: '棋盘格爱心', category: '抽象',
    art: [
      '.PVP...PVP.',
      'PVPVP.PVPVP',
      'VPVPVPVPVPV',
      'PVPVPVPVPVP',
      'VPVPVPVPVPV',
      '.VPVPVPVPV.',
      '..VPVPVPV..',
      '...VPVPV...',
      '....VPV....',
      '.....V.....',
    ],
  },
  {
    id: 'rainbow-cloud', name: '奶油彩虹云', category: '抽象',
    art: [
      '...PPPPP...',
      '..POOOOOP..',
      '.POYYYYYOP.',
      'POYCCCCCYOP',
      'POYCVVVCYOP',
      'POYCV.VCYOP',
      'WWWW...WWWW',
      'WKWW...WWKW',
      'WWW.....WWW',
    ],
  },
  {
    id: 'sparkle-flower', name: '闪闪软糖花', category: '抽象',
    art: [
      '.....V.....',
      '....VPV....',
      '.V..VPV..V.',
      'VPVVPPPVVPV',
      '.VPPYYYPPV.',
      '..PPYKYPP..',
      '.VPPYYYPPV.',
      'VPVVPPPVVPV',
      '.V..VPV..V.',
      '....VPV....',
      '.....V.....',
    ],
  },
  { id: 'chick', name: '小黄鸡', category: '动物', art: ['...RRR....', '..RYYYR...', '.YYYYYYYY.', 'YYYYYYYYYY', 'YYWYYYWYYY', 'YKKYYYKKYY', 'YYYYOYYYYY', 'YYYOOOYYYY', '.YYYYYYYY.', '..YY..YY..'] },
  { id: 'cat-flower', name: '花环小猫', category: '动物', art: ['..P..G..P.', '.PGPPGPPG.', 'PGYPPGPPGP', 'GPPPPPPPPG', 'PPWWPPWWPP', 'PPKKPPKKPP', '.PPPPPPPP.', '..PPOOP...', '.PPPPPPPP.', 'P..P..P..P'] },
  { id: 'cactus', name: '小仙人掌', category: '其他', art: ['....P.....', '....G.....', '..GGGGG...', '..GCGCG...', 'GGGGGGGG..', 'GCGGGGCG..', 'GGGGGGGGG.', '..GGGGGGG.', '...GGGG...', '....GG....'] },
  { id: 'watermelon', name: '西瓜', category: '食物', art: ['...GGGG....', '..GGGGGGG..', '.GCGGGCGGG.', 'GGGGGGGGGGG', 'GCGGGGCGGGG', 'GGGGGGGGGGG', '.RRRRRRRRR.', '..RKKRKKR..', '...RRRRR...', '....RR.....'] },
  { id: 'mushroom', name: '蘑菇', category: '其他', art: ['...RRRR....', '.RRRRRRRR..', 'RRWWRRWWRRR', 'RRRRRRRRRRR', '..OOOOOO...', '..OWOOWO...', '..OOOOOO...', '..OOWOOO...', '...OOOO....', '...OOOO....'] },
  { id: 'heart', name: '爱心', category: '其他', art: ['.RRR..RRR..', 'RRRRRRRRRR.', 'RRRRRRRRRRR', 'RRRRRRRRRRR', '.RRRRRRRRR.', '..RRRRRRR..', '...RRRRR...', '....RRR....', '.....R.....', '..........'] },
]

export const patternTemplates = designs.map(template => {
  const width = Math.max(...template.art.map(row => row.length))
  const cells = template.art.flatMap(row => [...row.padEnd(width, '.')].map(pixel => pixel === '.' ? '' : pixel))
  return { ...template, width, height: template.art.length, cells }
})

export type PatternTemplate = typeof patternTemplates[number]

export const templateScale = 4
