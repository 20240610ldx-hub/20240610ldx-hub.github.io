/** Published figures the examinations study draws (the sources are in data/analysis/examination-mobility.ts). */

/** gross enrolment ratio of higher education, %, China Statistical Yearbook 2025 table 21-13 */
export const GER: [number, number][] = [
  [1995, 7.2], [1996, 8.3], [1997, 9.1], [1998, 9.8], [1999, 10.5], [2000, 12.5], [2001, 13.3], [2002, 15.0], [2003, 17.0], [2004, 19.0],
  [2005, 21.0], [2006, 22.0], [2007, 23.0], [2008, 23.3], [2009, 24.2], [2010, 26.5], [2011, 26.9], [2012, 30.0], [2013, 34.5], [2014, 37.5],
  [2015, 40.0], [2016, 42.7], [2017, 45.7], [2018, 48.1], [2019, 51.6], [2020, 54.4], [2021, 57.8], [2022, 59.6], [2023, 60.2], [2024, 60.8],
];

/** intake of undergraduate and junior-college students, 10,000 people, table 21-9 */
export const INTAKE: [number, number][] = [
  [1978, 40.2], [1980, 28.1], [1985, 61.9], [1990, 60.9], [1995, 92.6], [2000, 220.6], [2001, 268.3], [2002, 320.5], [2003, 382.2],
  [2004, 447.3], [2005, 504.5], [2006, 546.1], [2007, 565.9], [2008, 607.7], [2009, 639.5], [2010, 661.8], [2011, 681.5], [2012, 688.8],
  [2013, 699.8], [2014, 721.4], [2015, 737.8], [2016, 748.6], [2017, 761.5], [2018, 791.0], [2019, 914.9], [2020, 967.5], [2021, 1001.3],
  [2022, 1014.5], [2023, 1042.2], [2024, 1068.9],
];

/** years between a parent's and a child's arrival at university age, as the scenario takes it */
export const GENERATION = 27;

/** Pan Guangdan and Fei Xiaotong, 科举与社会流动, 社会科学 4(1), 1947: 915 printed papers of Qing tribute students, provincial and
 *  metropolitan graduates. `none[i]`: how many had no degree (生员 included) in the nearest i+1 generations, pp. 11-12. */
export const PAN_FEI = { papers: 915, none: [306, 192, 152, 129, 122] };

/** the same papers by where the family had lived, p. 13: [key, papers, of which the father had no degree] */
export const PAN_FEI_HOME: ["city" | "town" | "village" | "unknown", number, number][] = [
  ["city", 398, 128],
  ["town", 48, 17],
  ["village", 312, 113],
  ["unknown", 157, 48],
];

/** Liang Chen, James Lee and others, 无声的革命 (2013), table 3-2, pp. 114-115: parents' occupation at Peking University (either
 *  parent) and Soochow University (father), against the occupations of the country or of Jiangsu in the censuses of 1990 and
 *  2000. Rows: heads of organisations, professionals, commerce and services, farming, production and transport. */
export const CAREERS = {
  pku: {
    early: { pop: [1.8, 5.3, 5.4, 70.6, 15.2], stu: [31.3, 47.9, 2.8, 21.4, 15.8] },
    late: { pop: [1.7, 5.7, 9.2, 64.3, 15.9], stu: [39.2, 39.2, 4.2, 15.0, 20.8] },
  },
  soochow: {
    early: { pop: [2.8, 5.3, 6.6, 58.2, 25.6], stu: [27.3, 23.5, 1.9, 24.7, 13.0] },
    late: { pop: [2.6, 5.8, 11.0, 52.3, 25.3], stu: [29.3, 9.2, 4.4, 26.8, 21.0] },
  },
};
