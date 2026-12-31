// Competition ranking: 1, 1, 3. Both tied classes aim for the same higher score.
export function ranked(input) {
  const sorted = input.slice().sort((a,b) => b.count-a.count);
  let rank = 1, above = null;
  return sorted.map((item,i) => {
    const previous = sorted[i-1]?.count;
    if (previous > item.count) { rank = i+1; above = previous; }
    return { ...item, rank, tied:previous === item.count || sorted[i+1]?.count === item.count,
      gap:above === null ? null : above - item.count };
  });
}

// The API has already applied its check-in and withdrawal rules. Sum the
// full, anonymous year + class projection before taking any display slice.
// Custom numbers still count on the other boards but cannot become a 25th row.
export const classSlots = 24;
export function byNumber(classes) {
  const all = Array.from({length:classSlots}, (_,i) => ({classNo:i+1,count:0}));
  for (const {classNo,count} of classes) {
    if (Number.isInteger(classNo) && classNo>=1 && classNo<=classSlots)
      all[classNo-1].count += count;
  }
  // Sorting is stable, so equal counts keep ascending class numbers.
  // Untouched classes are available to visit, without a rank or a medal.
  const active = ranked(all.filter(r=>r.count>0));
  const pending = all.filter(r=>!r.count).map(r=>({...r,rank:null,tied:false,gap:null}));
  return active.concat(pending);
}
