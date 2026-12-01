export type ZoneId = 'front' | 'center' | 'right' | 'back';

export interface SchoolLocation {
  id: string;
  name: string;
  shortName: string;
  zone: ZoneId;
  zoneLabel: string;
  spec: string;
  description: string;
  accentColor: string;
  labelPos: [number, number, number];
  cameraPos: [number, number, number];
  targetPos: [number, number, number];
}

export const OVERVIEW_VIEW = {
  cameraPos: [38, 38, 62] as [number, number, number],
  targetPos: [0, 2.5, 4] as [number, number, number],
};

export const SCHOOL_LOCATIONS: SchoolLocation[] = [
  {
    id: 'gate',
    name: 'ประตูทางเข้าและป้ายโรงเรียน',
    shortName: 'ประตูทางเข้า',
    zone: 'front',
    zoneLabel: 'ด้านหน้า (ทิศใต้)',
    spec: 'ป้ายชื่อโรงเรียน · ป้อมยาม',
    description:
      'ซุ้มประตูทางเข้าหลักทางทิศใต้ พร้อมป้ายชื่อ “โรงเรียนน้ำโสมพิทยาคม” ประดับสวนดอกไม้สีสันสดใสและป้อมรักษาความปลอดภัย',
    accentColor: '#16a34a',
    labelPos: [0, 8.2, 35.5],
    cameraPos: [-12, 9.5, 53],
    targetPos: [-1.5, 2.8, 35.5],
  },
  {
    id: 'road',
    name: 'ถนนใหญ่หน้าโรงเรียน',
    shortName: 'ถนนใหญ่',
    zone: 'front',
    zoneLabel: 'ด้านหน้า (ทิศใต้)',
    spec: 'ทางหลวง 2 ช่องจราจร · ทางม้าลาย',
    description:
      'ถนนสายหลักด้านหน้าโรงเรียน พร้อมทางม้าลายข้ามถนน ไฟส่องสว่างริมทาง และรถรับ-ส่งนักเรียนที่สัญจรผ่านอย่างเป็นระเบียบ',
    accentColor: '#64748b',
    labelPos: [14, 4.5, 44],
    cameraPos: [22, 11, 61],
    targetPos: [4, 1.5, 43],
  },
  {
    id: 'flagpole',
    name: 'เสาธงชาติและลานเข้าแถว',
    shortName: 'เสาธงชาติ',
    zone: 'center',
    zoneLabel: 'โซนกลาง',
    spec: 'แท่นพิธี · ธงไตรรงค์',
    description:
      'เสาธงชาติไทยตั้งตระหง่านกลางลานคอนกรีตอเนกประสงค์ เป็นศูนย์รวมกิจกรรมหน้าเสาธงยามเช้าของคณะครูและนักเรียน',
    accentColor: '#dc2626',
    labelPos: [0, 14.2, 24],
    cameraPos: [13, 9.5, 35],
    targetPos: [0, 5.2, 24],
  },
  {
    id: 'lawn',
    name: 'สนามหญ้าและสนามกีฬา',
    shortName: 'สนามหญ้า',
    zone: 'center',
    zoneLabel: 'โซนกลาง',
    spec: 'สนามฟุตบอล · ลู่วิ่งรอบสนาม',
    description:
      'สนามหญ้าสีเขียวขจีกลางโรงเรียน พร้อมเส้นสนามฟุตบอล ประตูโกล ลู่วิ่งดินเผารอบสนาม และม้านั่งพักผ่อนสำหรับนักเรียน',
    accentColor: '#22c55e',
    labelPos: [-14, 4.5, 13],
    cameraPos: [-28, 13, 28],
    targetPos: [-13, 1, 13],
  },
  {
    id: 'dome',
    name: 'โดมอเนกประสงค์',
    shortName: 'โดมอเนกประสงค์',
    zone: 'center',
    zoneLabel: 'โซนกลาง',
    spec: 'หลังคาโค้ง · ลานกีฬาในร่ม',
    description:
      'โดมหลังคาโค้งขนาดใหญ่ด้านหน้าอาคารเรียนหลัก ใช้สำหรับจัดกิจกรรมรวมพล การแข่งขันบาสเกตบอล ฟุตซอล และพิธีสำคัญต่าง ๆ',
    accentColor: '#0284c7',
    labelPos: [0, 10.6, 1.5],
    cameraPos: [17, 10.5, 16.5],
    targetPos: [0, 3.2, 1.5],
  },
  {
    id: 'main-building',
    name: 'อาคารเรียนหลัก 3 ชั้น (หลังคาสีเขียว)',
    shortName: 'อาคารเรียนหลัก 3 ชั้น',
    zone: 'center',
    zoneLabel: 'โซนกลาง',
    spec: '3 ชั้น · หลังคาสีเขียว',
    description:
      'อาคารเรียนอำนวยการหลัก 3 ชั้น โดดเด่นด้วยหลังคาทรงปั้นหยาสีเขียวมรกตและหน้าจั่วตราโรงเรียน เป็นศูนย์กลางการบริหารและห้องเรียนหลัก',
    accentColor: '#059669',
    labelPos: [0, 16.5, -10.5],
    cameraPos: [19, 14, 7],
    targetPos: [0, 5.5, -10.5],
  },
  {
    id: 'building-4',
    name: 'อาคาร 4',
    shortName: 'อาคาร 4',
    zone: 'right',
    zoneLabel: 'โซนขวา',
    spec: '3 ชั้น · ปีกตะวันออก',
    description:
      'อาคารเรียน 4 ตั้งอยู่ทางโซนขวาของโรงเรียน โดดเด่นด้วยหลังคาสีส้มอิฐ มีระเบียงทางเดินเชื่อมต่อลานกลางและร่มเงาไม้ประดับ',
    accentColor: '#ea580c',
    labelPos: [28, 15.2, 1.5],
    cameraPos: [8, 13.5, 16],
    targetPos: [27, 5, 1.5],
  },
  {
    id: 'science-building',
    name: 'ตึกวิทย์ 2 ชั้น',
    shortName: 'ตึกวิทย์ 2 ชั้น',
    zone: 'back',
    zoneLabel: 'โซนด้านหลัง',
    spec: '2 ชั้น · ห้องปฏิบัติการ',
    description:
      'อาคารวิทยาศาสตร์ 2 ชั้น โซนด้านหลังฝั่งซ้าย หลังคาสีฟ้าสดใส ประกอบด้วยห้องแล็บฟิสิกส์ เคมี ชีววิทยา และแผงโซลาร์เซลล์บนดาดฟ้า',
    accentColor: '#0ea5e9',
    labelPos: [-24, 12.5, -27],
    cameraPos: [-35, 11.5, -9],
    targetPos: [-24, 4, -27],
  },
  {
    id: 'canteen',
    name: 'โรงอาหาร',
    shortName: 'โรงอาหาร',
    zone: 'back',
    zoneLabel: 'โซนด้านหลัง',
    spec: 'โถงโปร่ง · ศูนย์อาหารนักเรียน',
    description:
      'โรงอาหารกลางแจ้งแบบโปร่งสบาย โซนด้านหลังตรงกลาง หลังคาทรงจั่วคู่สีเหลืองอำพัน มีร้านอาหารหลากหลายและโต๊ะรับประทานอาหารเป็นระเบียบ',
    accentColor: '#d97706',
    labelPos: [0, 10.2, -28],
    cameraPos: [-13, 9.2, -16],
    targetPos: [0, 2.8, -28],
  },
  {
    id: 'building-5',
    name: 'ตึก 5 (อาคาร 3 ชั้น)',
    shortName: 'ตึก 5 อาคาร 3 ชั้น',
    zone: 'back',
    zoneLabel: 'โซนด้านหลัง',
    spec: '3 ชั้น · ปีกหลังขวา',
    description:
      'อาคารเรียน 5 สูง 3 ชั้น โซนด้านหลังฝั่งขวา หลังคาสีน้ำเงินกรมท่า รองรับห้องเรียนระดับมัธยมศึกษาและห้องสมุดกลุ่มสาระฯ',
    accentColor: '#2563eb',
    labelPos: [25, 15.2, -27],
    cameraPos: [36, 13, -9],
    targetPos: [25, 5, -27],
  },
];

export const ZONE_GROUPS: { id: ZoneId; label: string }[] = [
  { id: 'front', label: 'ด้านหน้า (ทิศใต้)' },
  { id: 'center', label: 'โซนกลาง' },
  { id: 'right', label: 'โซนขวา' },
  { id: 'back', label: 'โซนด้านหลัง' },
];
