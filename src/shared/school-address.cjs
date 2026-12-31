// Production links always lead to this school's directory, including when
// copied from an offline card, a map alias or a local preview.
const hub = 'https://back-to-campus.acegamers.top';
const schoolPath = '/yuss121';
const schoolBase = () => hub + schoolPath;
const publicOrigin = origin => origin === hub;
function scopedPath(pathname = '') {
  return pathname === schoolPath || pathname.startsWith(schoolPath + '/') ? schoolPath : '';
}
function inviteURL(card) {
  return schoolBase() + (card.path === '/' ? '' : card.path);
}
// Give the reshot gate its own public image path, independent of the
// earlier link preview cache. Older invitations keep their original files.
function thumbnailName(base) {
  return base === 'campus' ? 'campus-entry.jpg' : base + '-thumb.jpg';
}
exports.thumbnailName = thumbnailName;
exports.hub = hub;
exports.schoolPath = schoolPath;
exports.publicOrigin = publicOrigin;
exports.scopedPath = scopedPath;
exports.schoolBase = schoolBase;
exports.inviteURL = inviteURL;

// Never inherit the visitor URL, room, visit receipt or optional form fields.
function classInviteURL(year, classNo) {
  if (!Number.isInteger(year) || year < 1927 || year > 9999 ||
      !Number.isInteger(classNo) || classNo < 1 || classNo > 99) return null;
  return schoolBase() + '?book=card&year=' + year + '&group=' + classNo;
}
exports.classInviteURL = classInviteURL;
