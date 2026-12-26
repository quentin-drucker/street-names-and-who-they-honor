// Who each street honors. Every entry has at least one source; a street without one stays out
// and is shown as bare copper. `year` is when this name was first given to this street (null: not found).
// `sure`: 'known' (sources agree and state it), 'likely' (a source's inference), 'disputed' (sources differ).

const W = slug => ['Writes of Way', `https://www.writesofway.org/${slug}/`];
const WEDGWOOD = ['Wedgwood in Seattle History', 'https://wedgwoodinseattlehistory.com/2015/10/10/seattle-street-names/'];
const ORIGINS = ['Wedgwood in Seattle History', 'https://wedgwoodinseattlehistory.com/2018/01/20/searching-for-the-origins-of-seattle-street-names/'];
const QUEEN_ANNE = ['Queen Anne Historical Society', 'https://www.qahistory.org/articles/from-aetna-to-warren'];

/** The glazes. `ink` is the lettering on top of the fired color. */
export const KINDS = {
  settler: { label: 'Settlers and their families', color: '#1b49cf', ink: '#ffffff' },
  power: { label: 'Presidents, politicians, a general', color: '#b01f2e', ink: '#ffffff' },
  later: { label: 'Later Seattle figures', color: '#f0a41c', ink: '#2a1b0a' },
  place: { label: 'Places and water', color: '#1f9360', ink: '#ffffff' },
  idea: { label: 'Ideas, trees and buildings', color: '#e58bb0', ink: '#35101f' },
  number: { label: 'Just a number', color: '#e6e3d8', ink: '#26303a' },
};

const n = (kind, year, who, life, story, sources, more = {}) => ({ kind, year, who, life, story, sources, sure: 'known', ...more });

export const NAMES = {
  // --- settlers and their families
  'Denny Way': n('settler', 1895, 'David Denny', '1832–1903', 'He landed at Alki Point in 1851 and later gave the city its first cemetery, now Denny Park. The crash of 1893 took nearly everything he owned.', [W('denny-way'), QUEEN_ANNE], { family: 'Denny' }),
  'Yesler Way': n('settler', null, 'Henry Yesler', '1810–1892', 'His steam sawmill stood at the foot of this street, then called Mill Street, and employed almost every settler in town. He was mayor twice.', [W('yesler-way')]),
  'Mercer Street': n('settler', 1882, 'Thomas Mercer', '1813–1898', 'He homesteaded 160 acres here, served as a judge, and named Lake Washington and Lake Union, which already had Lushootseed names. Mercer Island is his too.', [W('mercer-street'), ORIGINS]),
  'Boren Avenue': n('settler', null, 'Carson Boren', '1824–1912', 'Said to have built Seattle’s first cabin, in 1852. He was the county’s first sheriff, and sold his 320 downtown acres for $500 in 1855.', [W('boren-avenue')], { family: 'Denny' }),
  'Terry Avenue': n('settler', null, 'Charles Terry', '1830–1867', 'He opened the first store in King County, then bought into Boren’s claim and helped give the land for the university’s first campus.', [W('terry-avenue')]),
  'Bell Street': n('settler', 1870, 'William Bell', '1817–1887', 'The Bell of Belltown. This was his land. Three streets nearby carry the names of his daughters and a son-in-law.', [W('bell-street')], { family: 'Bell' }),
  'Olive Way': n('settler', 1872, 'Olive Bell Stewart', '1846–1921', 'William Bell’s daughter, five years old when the Denny Party landed. The street began as Olive Street and runs beside her husband’s.', [W('olive-way')], { family: 'Bell', woman: true }),
  'Virginia Street': n('settler', 1872, 'Virginia Bell Hall', '1847–1931', 'Olive’s sister, four when the family landed. The street was named when their mother’s heirs divided her land.', [W('virginia-street')], { family: 'Bell', woman: true }),
  'Stewart Street': n('settler', 1872, 'Joseph Stewart', '1830–1889', 'He married Olive Bell, and got the street next to hers.', [W('stewart-street')], { family: 'Bell' }),
  'Lenora Street': n('settler', 1873, 'Lenora Denny', '1847–1915', 'Arthur Denny’s daughter, four when the family landed at Alki. She died in a car crash that also killed the historian Thomas Prosch.', [W('lenora-street')], { family: 'Denny', woman: true }),
  'Blanchard Street': n('settler', 1873, 'John M. Blanchard', 'dates not found', 'He witnessed the plat that created the street. Arthur Denny’s granddaughter puzzled over the name until she found his signature.', [W('blanchard-street')], { sure: 'likely' }),
  'James Street': n('settler', 1853, 'James Marion Denny', '1824–1854', 'Arthur Denny’s younger brother was too ill to leave Oregon and died the next year. He got two streets: his first name, and his middle one.', [W('james-street'), WEDGWOOD], { family: 'Denny' }),
  'Marion Street': n('settler', 1853, 'James Marion Denny', '1824–1854', 'Denny’s granddaughter said it was for his brother. In 1936 a historian credited Francis Marion, the “Swamp Fox” of the Revolution. Both may be right: the brother was named for the general.', [W('marion-street'), WEDGWOOD], { family: 'Denny', sure: 'disputed' }),
  'John Street': n('settler', null, 'Two John Dennys', '1793–1875 and 1862–1913', 'One street, two people: the father of Arthur and David Denny, and David’s son.', [W('john-street')], { family: 'Denny' }),
  'Pike Street': n('settler', 1869, 'John Pike', '1814–1903', 'He designed and built the Territorial University. His son Harvey’s obituary claims that the street was named for Harvey instead.', [W('pike-street'), WEDGWOOD], { sure: 'disputed' }),
  'Dexter Avenue': n('settler', null, 'Dexter Horton', '1825–1904', 'He arrived in 1853 and founded the city’s first bank in 1870. Through many mergers it became Seafirst.', [W('dexter-avenue-n'), QUEEN_ANNE]),
  'Maynard Avenue': n('settler', 1895, 'David “Doc” Maynard', '1808–1873', 'Seattle’s first doctor and first merchant, credited with naming the town after his friend, Chief Seattle. His plat honored four pro-slavery Democrats.', [W('maynard-avenue-s')]),
  'Charles Street': n('settler', 1876, 'Charles Plummer', 'died 1866', 'His stepson, George Harris, platted this land ten years after his death and used both halves of his name. Plummer Street is just to the south.', [W('s-charles-street')]),
  'Pontius Avenue': n('settler', 1895, 'Rezin and Margaret Pontius', 'dates not found', 'They platted this neighborhood in 1875. An earlier Pontius Street, one over, became Melrose in the same renaming.', [W('pontius-avenue-n')]),

  // --- presidents and politicians
  'Washington Street': n('power', 1853, 'George Washington', '1732–1799', 'The first president, on Doc Maynard’s first plat. The territory was named for him the same year.', [W('s-washington-street'), WEDGWOOD]),
  'Jefferson Street': n('power', 1853, 'Thomas Jefferson', '1743–1826', 'The third president. His was the southernmost of the streets named on Arthur Denny’s first plat.', [WEDGWOOD]),
  'Madison Street': n('power', 1853, 'James Madison', '1751–1836', 'The fourth president. This is the only street in the city that runs unbroken from salt water to Lake Washington.', [W('madison-street'), WEDGWOOD]),
  'Jackson Street': n('power', 1853, 'Andrew Jackson', '1767–1845', 'The seventh president, a slaveholder who drove Native removal. Some have asked that the street honor a different Jackson.', [W('s-jackson-street'), WEDGWOOD]),
  'King Street': n('power', 1853, 'William Rufus King', '1786–1853', 'A slaveholding senator who was vice president for 45 days. King County had his name too, until it was rededicated to Martin Luther King Jr. The street was not.', [W('s-king-street')]),
  'Lane Street': n('power', 1853, 'Joseph Lane', '1801–1881', 'He governed Oregon Territory when it included Seattle, and in 1860 ran for vice president on the pro-slavery, pro-secession ticket.', [W('s-lane-street')]),
  'Weller Street': n('power', 1853, 'John B. Weller', '1812–1875', 'A pro-slavery senator from California, who planned for his state to become independent if civil war came.', [W('s-weller-street')]),
  'Warren Avenue': n('power', null, 'General Joseph Warren', '1741–1775', 'Killed at Bunker Hill, and remembered as an early martyr of the American Revolution.', [QUEEN_ANNE]),

  // --- later Seattle figures
  'Minor Avenue': n('later', null, 'Dr. Thomas Minor', '1844–1889', 'Mayor of Port Townsend, then of Seattle. He drowned on a duck-hunting trip off Whidbey Island.', [W('minor-avenue')]),
  'Howell Street': n('later', 1875, 'Captain Jefferson Davis Howell', '1846–1875', 'A Confederate Navy veteran and brother-in-law of Jefferson Davis. He went down with the steamship Pacific and nearly 275 others, weeks before this street was platted.', [W('howell-street')], { sure: 'likely' }),
  'Hubbell Place': n('later', 1906, 'The Hubbell family', 'Frank, died 1905; Helen, died 1948', 'Helen Moore Hubbell, recently widowed, deeded part of the land. Her husband Frank had been a real estate investor. The record does not say which of them is meant.', [W('hubbell-place')], { sure: 'likely' }),
  'Dearborn Street': n('later', 1895, 'Henry H. Dearborn', 'dates not found', 'One of the city’s early real estate developers. Until 1895 much of this was Mikado Street.', [['SEAtoday', 'https://seatoday.6amcity.com/historic-street-names-seattle-wa'], ['GeologyWriter', 'https://geologywriter.com/tag/mikado-street/']], { sure: 'likely' }),
  'Dilling Way': n('later', null, 'George Dilling', 'mayor 1911–1912', 'He turned the empty lot of the old city hall into a park. The 200-foot street beside it kept his name; the park did not.', [W('dilling-way')]),
  'Prefontaine Place': n('later', null, 'Father Francis Prefontaine', 'founded his church in 1870', 'Seattle’s first Catholic priest. The street cuts through the block where his church, the city’s first Catholic one, stood.', [W('prefontaine-place-s')]),
  'August Wilson Way': n('later', 2008, 'August Wilson', '1945–2005', 'The playwright lived in Seattle from 1994 until his death. This walkway through Seattle Center had been part of Republican Street.', [['Playbill', 'https://playbill.com/article/seattle-honors-late-playwright-with-august-wilson-way-com-155048'], ['HistoryLink', 'https://historylink.org/file/10315']]),
  'Lenny Wilkens Way': n('later', 2021, 'Lenny Wilkens', 'born 1937', 'He played for the SuperSonics, then coached them to the 1979 championship. One block of Thomas Street, beside the arena, is his.', [W('lenny-wilkens-way')]),
  'Sue Bird Court': n('later', 2024, 'Sue Bird', 'born 1980', 'Four titles with the Storm and five Olympic golds. It is called a court, not a street, for the obvious reason.', [W('sue-bird-court-n')], { woman: true }),
  'Barbara Bailey Way': n('later', 2019, 'Barbara Bailey', 'died 2018', 'Her bookstores were a gathering place for LGBTQ+ Seattle. This block of Denny Way was renamed the year after she died.', [W('e-barbara-bailey-way'), W('denny-way')], { woman: true }),

  // --- places and water
  'Seattle Boulevard': n('place', 2010, 'The city, and so Chief Seattle', 'siʔaɫ', 'Named for the city, which is named for the leader of the Duwamish and Suquamish. Of the names here with a source, it is the only one that leads back to a Native person.', [W('seattle-boulevard-s')]),
  'Elliott Avenue': n('place', 1895, 'Elliott Bay', 'and Samuel Elliott, 1822–1876', 'The bay was named for a midshipman on the Wilkes Expedition of 1841, though for years a chaplain got the credit.', [W('elliott-avenue')]),
  'Alaskan Way': n('place', 1936, 'Alaska', 'and the gold rush', 'Once Railroad Avenue. The city council had approved “Cosmos Quay” in 1935, then thought better of it. A group of Alaska and Yukon pioneers pushed for this name.', [W('alaskan-way')]),
  'Cherry Street': n('place', 1853, 'Cherry Grove, Illinois', '', 'The town the Dennys left for the Oregon Trail. This was their granddaughter’s belief, not a record.', [W('cherry-street'), WEDGWOOD], { sure: 'likely' }),
  'Columbia Street': n('place', 1853, 'The Columbia River, or a territory that never was', '', 'Settlers, Arthur Denny among them, asked Congress for a Territory of Columbia. Congress chose Washington, weeks before this street was platted.', [WEDGWOOD], { sure: 'disputed' }),
  'Seneca Street': n('place', 1861, 'Seneca, New York', '', 'Perhaps Seneca Falls, hometown of the minister David Blaine, or Seneca Lake, where the banker Dexter Horton was born.', [WEDGWOOD], { sure: 'disputed' }),
  'Spring Street': n('place', 1853, 'The springs on the shore', '', 'Fresh water rose here beside a sandy beach. Native people camped at the spot, called dzidzəlalič, long before it was a street.', [W('spring-street'), WEDGWOOD]),
  'Western Avenue': n('place', 1895, 'West of Front Street', '', 'It was the first street west of what is now 1st Avenue. Before 1895 it was simply West Street.', [W('western-avenue')]),
  'Westlake Avenue': n('place', 1895, 'The west shore of Lake Union', '', 'One of a set with Eastlake and Northlake. There was once a Southlake too.', [W('westlake-avenue')]),
  'Eastlake Avenue': n('place', 1895, 'The east shore of Lake Union', '', 'Four differently named streets were joined under this name in the great renaming of 1895.', [W('eastlake-avenue-e')]),
  'Fairview Avenue': n('place', 1895, 'A view of the lake', '', 'Probably for the view over Lake Union. The name came from a homestead association that helped working families buy houses.', [W('fairview-avenue-n')], { sure: 'likely' }),
  'Aurora Avenue': n('place', 1888, 'Aurora, Illinois', '', 'The hometown of the dentist who filed the plat. Another story says it points toward the aurora borealis, but the dates do not fit.', [W('aurora-avenue-n'), ORIGINS], { sure: 'disputed' }),
  'Queen Anne Avenue': n('place', 1895, 'Queen Anne Hill', '', 'The hill was named for a style of house, not directly for the queen. Part of this road used to be Temperance Street.', [W('queen-anne-avenue-n')]),
  'Bay Street': n('place', 1895, 'Elliott Bay', '', 'It had been Grant Street. The bay at the end of the block is the likely reason for the change.', [W('bay-street')], { sure: 'likely' }),
  'Airport Way': n('place', 1931, 'Boeing Field', '', 'It leads to the old airport, not to Sea–Tac. A neighborhood club asked for the name because visitors kept getting lost.', [W('airport-way-s')]),

  // --- ideas, trees and buildings
  'University Street': n('idea', 1861, 'The Territorial University', 'opened 1861', 'The university moved away in 1895. The street kept the name, and the university kept the land.', [W('university-street'), WEDGWOOD]),
  'Union Street': n('idea', 1861, 'The Union, perhaps', '', 'It was platted months after the Civil War began. Nobody wrote down the reason, but the timing is hard to ignore.', [WEDGWOOD], { sure: 'likely' }),
  'Republican Street': n('idea', 1889, 'The Republican Party', '', 'David Denny’s party, on David Denny’s land.', [W('republican-street')]),
  'Occidental Avenue': n('idea', 1895, 'The Occidental Hotel', '', 'The hotel looked down this street. It once had a twin, Oriental Avenue, which is now 3rd Avenue South.', [W('occidental-avenue-s')], { sure: 'likely' }),
  'Terrace Street': n('idea', 1876, 'A very steep hill', '', 'It was Pine Street until the city noticed it already had one. The new name probably describes the climb.', [W('terrace-street')], { sure: 'likely' }),
  'Convention Place': n('idea', 1988, 'The convention center', '', 'A freeway frontage road that ended up as a tunnel underneath the building it is named for.', [W('convention-place')]),
  'Eagle Street': n('idea', 1881, 'The Eagle Manufacturing Company', '', 'The company is written on the plat beside the street, and has left almost no other trace.', [W('eagle-street')], { sure: 'likely' }),
  'Alder Street': n('idea', 1872, 'The alder tree', '', 'One of a row of streets named for trees.', [W('alder-street'), W('e-spruce-street')]),
  'Spruce Street': n('idea', 1895, 'The spruce tree', '', 'It was Cedar Street, until the city had two of those.', [W('e-spruce-street')]),
};

export const NOW = 2026;
export const isNumber = name => /^\d/.test(name);

/** What we can say about any street on the map, or null when no source was found. */
export function about(name) {
  if (NAMES[name]) return NAMES[name];
  if (isNumber(name)) return { kind: 'number', year: name === '1st Avenue' ? 1895 : null, who: 'Nobody', life: '', story: 'It counts blocks uphill from the water.', sources: name === '1st Avenue' ? [ORIGINS] : [], sure: 'known' };
  return null;
}

/** The numbers the page quotes, counted from the entries so that they cannot drift. */
export function tally(names) {
  const known = names.filter(k => NAMES[k]);
  return {
    sourced: known.length,
    women: known.filter(k => NAMES[k].woman).length,
    people: known.filter(k => ['settler', 'power', 'later'].includes(NAMES[k].kind)).length,
    unsure: known.filter(k => NAMES[k].sure !== 'known').length,
    bare: names.filter(k => !about(k)).length,
  };
}
