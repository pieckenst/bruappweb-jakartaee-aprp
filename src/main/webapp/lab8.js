var bruFacesBusy=false;
function BruFacesMount(){
    new BruHeader({page:'lab8'}).renderInto(document.getElementById('lab8-header')).removeClass('enyo-fit');
    new BruNavigation({page:'lab8'}).renderInto(document.getElementById('lab8-nav')).removeClass('enyo-fit');
    new BruFooter({technology:'Jakarta Faces · CDI · Ajax'}).renderInto(document.getElementById('lab8-toolbar')).removeClass('enyo-fit');
    BruUI.mount();
    document.addEventListener('click',function(e){if(bruFacesBusy&&e.target.closest('.bru-faces-form input[type=submit]')){e.preventDefault();e.stopImmediatePropagation();}},true);
}
function BruFacesEvent(data){
    if(data.status==='begin'){bruFacesBusy=true;BruUI.busy(true,'Jakarta Faces: обработка…');}
    else if(data.status==='complete'){BruUI.phase('receiving','Ответ получен. Обновление представления…');}
    else if(data.status==='success'){bruFacesBusy=false;BruUI.busy(false);BruUI.decorate();var feedback=document.getElementById('feedback');var error=feedback&&feedback.querySelector('.bru-messages li');var result=feedback&&feedback.querySelector('.bru-result');BruUI.status(error?'Проверьте введённые данные':result?result.textContent.trim():'Представление обновлено',error?'error':'success');}
}
function BruFacesError(){bruFacesBusy=false;BruUI.busy(false);BruUI.notify('Не удалось обновить представление. Проверьте соединение и при необходимости перезагрузите страницу.','error');}

function BruFacesConfirm(button){
    if(bruFacesBusy)return false;
    if(button.dataset.bruConfirmed==='yes'){delete button.dataset.bruConfirmed;return true;}
    BruUI.confirm('Удалить выбранного сотрудника?').then(function(accepted){if(accepted&&!bruFacesBusy&&button.isConnected){button.dataset.bruConfirmed='yes';button.click();}});
    return false;
}
