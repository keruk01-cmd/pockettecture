export type PixelatePreset='daylight'|'golden'|'dawn'|'blue'|'night'|'foggy'|'rainy'|'snowy';
export const PIXELATE_PRESETS:Record<PixelatePreset,{name:string;sky:string;far:string;mid:string;near:string;building:string;water:string;light:string;intensity:number}>={
 daylight:{name:'맑은 낮',sky:'#589CDA',far:'#B5D5DF',mid:'#6FAD91',near:'#387D70',building:'#F6EAD0',water:'#68ABB7',light:'#fff5df',intensity:3},
 golden:{name:'해 질 녘',sky:'#F5D5AB',far:'#D1B29D',mid:'#A0A589',near:'#617D6B',building:'#F6DBAC',water:'#B4B5A0',light:'#ffd29b',intensity:2.8},
 dawn:{name:'새벽',sky:'#D7C9DC',far:'#A3A5C4',mid:'#838BA9',near:'#576B83',building:'#E8D9CF',water:'#9EA8C2',light:'#ecd7df',intensity:1.5},
 blue:{name:'블루아워',sky:'#929AC3',far:'#7C8BAF',mid:'#526B91',near:'#334E6E',building:'#D0C7D8',water:'#526D9D',light:'#ced4f4',intensity:1.2},
 night:{name:'밤',sky:'#0E1230',far:'#313A5D',mid:'#263F58',near:'#1A3447',building:'#A6B9C4',water:'#23445F',light:'#bed5ec',intensity:.9},
 foggy:{name:'안개',sky:'#E1E6DF',far:'#CDD8D0',mid:'#ADBCB3',near:'#829B92',building:'#F1EFE4',water:'#A8BDBD',light:'#eff3e7',intensity:1.2},
 rainy:{name:'비',sky:'#A0B3BC',far:'#849FA6',mid:'#64868B',near:'#425F69',building:'#C8D3D0',water:'#698C9B',light:'#cfdee2',intensity:1},
 snowy:{name:'눈',sky:'#DCE7ED',far:'#C6D6DE',mid:'#AEBFCB',near:'#8A9FAF',building:'#F9F5EA',water:'#A5BECF',light:'#e9f1ff',intensity:1.8}
};
// Land visible beyond the Seoul boundary, shared by the map and globe surfaces.
export const OUTSIDE_SEOUL_LAND='#91B376';
