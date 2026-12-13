/**
 * Checks for the admin's inbox that need no network: `npm run test:inbox`.
 * Nothing is read from or written to storage.
 */
import { kindOf, nameOf, readName, replyLink, reportPath, safeId, summariesFrom, webLink, type Message } from '../src/lib/inbox';

let failed = 0;
const check = (what: string, ok: boolean, got?: unknown) => {
  if (!ok) failed += 1;
  console.log(`  ${ok ? 'ok   ' : 'FAIL '} ${what}${ok || got === undefined ? '' : ` — ${JSON.stringify(got)}`}`);
};

const msg = (over: Partial<Message> = {}): Message => ({ id: '1797000000000-0123456789', at: 1797000000000, name: 'Sara Ahmed', email: 'sara@shop.example', plan: '', website: '', message: 'Hello\nthere', report: null, ...over });
const mark = (id: string, at: number, status: string) => `inbox/states/${id}/${at}-${status}`;

console.log('names');
const back = readName(nameOf(msg({ plan: 'Pro', website: 'www.shop.example/x' })));
check('a message reads back from its name', back?.name === 'Sara Ahmed' && back.email === 'sara@shop.example' && back.plan === 'Pro' && back.kind === 'plan' && back.site === 'shop.example' && back.preview === 'Hello there', back);
const huge = msg({ name: '漢'.repeat(120), email: `${'é'.repeat(190)}@a.co`, website: '漢'.repeat(300), message: '漢'.repeat(4000), plan: 'Not sure yet' });
check('the longest message still gets a name the store takes', nameOf(huge).length <= 950 && !!readName(nameOf(huge)), nameOf(huge).length);
const long = msg({ name: 'A'.repeat(120), email: `${'b'.repeat(180)}@example.com`, message: 'word '.repeat(800) });
check('a long email address is kept whole', readName(nameOf(long))?.email === long.email);
check('anything else in the store is ignored', readName('inbox/messages/nope') === null && readName('runs/1-a-b') === null && readName('inbox/messages/1797000000000-0123456789-!!') === null);

console.log('status');
const a = msg(), b = msg({ id: '1797000000001-abcdefabcd', at: 1797000000001 });
const list = summariesFrom([nameOf(a), nameOf(b), mark(a.id, 1797000000005, 'answered')]);
check('newest first, and a message waits until it is marked', list.map((m) => m.status).join() === 'open,answered' && list[0].id === b.id, list);
check('the latest mark wins, in any order', summariesFrom([mark(a.id, 1797000000009, 'open'), nameOf(a), mark(a.id, 1797000000005, 'answered')])[0].status === 'open');
check('a mark without its message shows nothing', summariesFrom([mark(a.id, 1797000000005, 'answered')]).length === 0);

console.log('what a visitor typed');
check('a plan request, a report and a message are told apart', kindOf(msg({ plan: 'Pro' })) === 'plan' && kindOf(msg({ report: { path: null, host: '', score: null, issues: null } })) === 'report' && kindOf(msg()) === 'message');
check('only web addresses become links', webLink('shop.example') === 'https://shop.example/' && webLink('http://shop.example:8080/a') === 'http://shop.example:8080/a' && webLink('shop.example:8080') === 'https://shop.example:8080/');
check('a script is never a link', ['javascript:alert(1)', 'JavaScript:alert(1)//a.b', 'data:text/html,x', 'mailto:a@b.co', 'nothing', ''].every((t) => webLink(t) === null), ['javascript:alert(1)', 'JavaScript:alert(1)//a.b', 'data:text/html,x', 'mailto:a@b.co', 'nothing', ''].map(webLink));
check('only our own report paths open', reportPath('https://www.procurveux.com/report/abc-1?x=1') === '/report/abc-1' && reportPath('https://evil.example/report/../admin') === null && reportPath('https://evil.example/login') === null && reportPath('nope') === null);
check('an id cannot point anywhere else', safeId(a.id) && !safeId('../../x') && !safeId('1797000000000-0123456789/..'));
const reply = replyLink(msg({ email: 'a?bcc=x@b.co', plan: 'Pro', message: 'One & two\n' + 'z'.repeat(4000) }));
check('a reply goes to one person, with the message quoted', reply.startsWith('mailto:a%3Fbcc%3Dx@b.co?subject=Re%3A%20your%20ProCurveUX%20Pro%20plan%20request&body=Hi%20Sara%2C') && reply.includes('%3E%20One%20%26%20two') && reply.length < 2000, reply.length);

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
