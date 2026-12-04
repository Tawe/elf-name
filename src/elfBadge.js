const workshopJobs = [
  'Head of Emergency Gift Wrapping',
  'Sleigh Bell Tuning Specialist',
  'Cookie Quality Inspector',
  'Director of Reindeer Snacks',
  'Lead Toy Tester',
  'Snow Globe Weather Observer',
  'Candy Cane Curl Inspector',
  'Reindeer Flight Dispatcher',
  'Gingerbread Building Inspector',
  'Tinsel Untangling Specialist',
  'Stocking Capacity Analyst',
  'Chimney Clearance Surveyor',
  'Hot Cocoa Temperature Monitor',
  'Director of Lost Mittens',
  'Senior Snowball Tester',
];

export function getElfEmployeeNumber(name) {
  let hash = 0;
  for (const character of name) {
    hash = (Math.imul(hash, 31) + character.codePointAt(0)) >>> 0;
  }
  return `NP-${String(hash % 1000000).padStart(6, '0')}`;
}

export function getWorkshopJob(name) {
  const nameTotal = Array.from(name).reduce((total, letter) => total + letter.codePointAt(0), 0);
  return workshopJobs[nameTotal % workshopJobs.length];
}

export function createElfBadge(name, portrait = null, { reservePortrait = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 1000;
  canvas.height = 620;
  const context = canvas.getContext('2d');

  context.fillStyle = '#174c38';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = '#e7bb70';
  context.lineWidth = 3;
  context.strokeRect(30, 30, 940, 560);

  context.fillStyle = '#fff3dc';
  context.fillRect(62, 62, 876, 496);

  context.fillStyle = '#a02327';
  context.fillRect(62, 62, 876, 124);
  context.textAlign = 'center';
  context.fillStyle = '#fff3dc';
  context.font = 'bold 36px sans-serif';
  context.fillText('NORTH POLE WORKSHOP', 500, 138);

  const hasPortraitSlot = portrait || reservePortrait;
  const textCenter = hasPortraitSlot ? 660 : 500;
  const textWidth = hasPortraitSlot ? 470 : 780;
  if (hasPortraitSlot) {
    context.fillStyle = '#174c38';
    context.fillRect(96, 247, 298, 298);
    if (portrait) {
      context.drawImage(portrait, 102, 253, 286, 286);
    }
  }

  context.fillStyle = '#174c38';
  context.font = 'bold 24px sans-serif';
  context.fillText('EMPLOYEE BADGE', textCenter, 257);
  context.font = 'bold 66px Georgia, serif';
  context.fillText(name, textCenter, 366, textWidth);

  context.font = '30px sans-serif';
  context.fillText(getWorkshopJob(name), textCenter, 431, textWidth);

  context.fillStyle = '#a02327';
  context.fillRect(textCenter - 55, 469, 110, 4);
  context.fillStyle = '#174c38';
  context.font = 'bold 23px sans-serif';
  context.fillText(`EMPLOYEE NO. ${getElfEmployeeNumber(name)}`, textCenter, 520);

  return canvas.toDataURL('image/png');
}
