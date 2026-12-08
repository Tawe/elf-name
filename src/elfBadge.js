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
  'Present Sorting Referee',
  'Department Lead for Squeaky Toys',
  'Reindeer Sweater Fitter',
  'Marshmallow Inventory Clerk',
  'Snowman Nose Placement Specialist',
  'Gift Tag Calligrapher',
  'Emergency Sleigh De-Icer',
  'Head of Wrapping Paper Repairs',
  'North Pole Glitter Cleanup Crew Chief',
  'Sleigh Parking Attendant',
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

  const pine = '#174c38';
  const cranberry = '#a02327';
  const snow = '#fff';

  context.fillStyle = pine;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = '#d8b376';
  context.lineWidth = 3;
  context.strokeRect(20, 20, 960, 580);

  context.fillStyle = snow;
  context.fillRect(32, 32, 936, 556);

  context.fillStyle = cranberry;
  context.fillRect(32, 32, 936, 120);
  context.textAlign = 'center';
  context.fillStyle = snow;
  context.font = 'bold 44px Georgia, serif';
  context.fillText('North Pole Workshop', 500, 106);

  context.save();
  context.beginPath();
  context.rect(32, 152, 936, 12);
  context.clip();
  context.strokeStyle = cranberry;
  context.lineWidth = 7;
  context.beginPath();
  for (let x = 29; x < 980; x += 18) {
    context.moveTo(x, 166);
    context.lineTo(x + 12, 150);
  }
  context.stroke();
  context.restore();

  const hasPortraitSlot = portrait || reservePortrait;
  const textX = hasPortraitSlot ? 432 : 500;
  const textWidth = hasPortraitSlot ? 476 : 820;
  if (hasPortraitSlot) {
    context.fillStyle = pine;
    context.fillRect(66, 186, 336, 336);
    if (portrait) {
      context.drawImage(portrait, 72, 192, 324, 324);
    }
  }

  context.textAlign = hasPortraitSlot ? 'left' : 'center';
  context.fillStyle = cranberry;
  context.font = 'bold 25px sans-serif';
  context.fillText('EMPLOYEE BADGE', textX, 239);

  context.fillStyle = pine;
  context.font = 'bold 74px Georgia, serif';
  const nameLines = [name];
  if (context.measureText(name).width > textWidth) {
    let shortestWidth = context.measureText(name).width;
    for (let index = name.indexOf(' '); index !== -1; index = name.indexOf(' ', index + 1)) {
      const first = name.slice(0, index);
      const second = name.slice(index + 1);
      const width = Math.max(context.measureText(first).width, context.measureText(second).width);
      if (width < shortestWidth) {
        shortestWidth = width;
        nameLines.splice(0, nameLines.length, first, second);
      }
    }
  }
  const nameBaseline = nameLines.length === 1 ? 344 : 321;
  nameLines.forEach((line, index) => {
    context.fillText(line, textX, nameBaseline + index * 76, textWidth);
  });
  context.font = '32px sans-serif';
  context.fillText(getWorkshopJob(name), textX, nameLines.length === 1 ? 400 : 450, textWidth);

  context.fillStyle = pine;
  context.fillRect(32, 538, 936, 50);
  context.fillStyle = snow;
  context.textAlign = 'right';
  context.font = 'bold 23px sans-serif';
  context.fillText(`EMPLOYEE NO. ${getElfEmployeeNumber(name)}`, 939, 571);

  return canvas.toDataURL('image/png');
}
