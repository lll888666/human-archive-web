// Illustrative family memories. All content remains readable without JavaScript.
const familyMemories={
 reunion:{title:['最想念的，','是围坐在一起。'],copy:'有些味道，过了很多年还记得。那一道拿手菜、饭桌上的笑声，还有总把好菜夹给你的那个人。',question:'你还记得，家里团圆时最常做哪道菜吗？'},
 childhood:{title:['院子不大，','却装得下整个童年。'],copy:'放学后的游戏、门口的那棵树，还有喊你回家吃饭的声音。走过很多地方，心里仍留着那条熟悉的小路。',question:'小时候住过的地方，你最先想起哪个画面？'},
 elders:{title:['后来才懂，','那些平常的叮咛。'],copy:'一张年轻时的合影，一段没听完的往事。我们熟悉他们做家人的模样，也想听听他们曾经怎样长大、怎样相遇。',question:'关于家里的长辈，你最想听他们讲哪段往事？'}
};
const memoryTabs=[...document.querySelectorAll('[data-memory]')];
function selectFamilyMemory(button){
 const memory=familyMemories[button.dataset.memory];if(!memory)return;
 memoryTabs.forEach(tab=>{const selected=tab===button;tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1});
 document.querySelector('#memory-story-title').replaceChildren(document.createTextNode(memory.title[0]),document.createElement('br'),document.createTextNode(memory.title[1]));
 document.querySelector('#memory-story-copy').textContent=memory.copy;
 document.querySelector('#memory-story-question').textContent=memory.question;
 document.querySelector('#memory-story-panel').setAttribute('aria-labelledby',button.id);
}
memoryTabs.forEach((button,index)=>{
 button.addEventListener('click',()=>selectFamilyMemory(button));
 button.addEventListener('keydown',event=>{
  let next;
  if(['ArrowRight','ArrowDown'].includes(event.key))next=(index+1)%memoryTabs.length;
  else if(['ArrowLeft','ArrowUp'].includes(event.key))next=(index+memoryTabs.length-1)%memoryTabs.length;
  else if(event.key==='Home')next=0;else if(event.key==='End')next=memoryTabs.length-1;
  if(next!==undefined){event.preventDefault();selectFamilyMemory(memoryTabs[next]);memoryTabs[next].focus()}
 });
});
const memoryTablist=document.querySelector('.memory-story-tabs');
if(memoryTablist){const query=matchMedia('(max-width:800px)');const orient=()=>memoryTablist.setAttribute('aria-orientation',query.matches?'horizontal':'vertical');orient();query.addEventListener('change',orient)}
