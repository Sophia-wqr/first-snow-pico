package art.firstsnow.spatiallab.content

import android.util.Log
import androidx.compose.foundation.Image
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.ui.input.pointer.pointerInput
import com.pico.spatial.ui.foundation.gesture.detectSpatialPointerEvent
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.pico.spatial.ui.design.Text
import com.pico.spatial.ui.foundation.content.SpatialView
import com.pico.spatial.ui.platform.containers.LocalSpatialNavigator
import art.firstsnow.spatiallab.*
import art.firstsnow.spatiallab.R
import art.firstsnow.spatiallab.platform.SpatialApplication
import kotlinx.coroutines.launch
import kotlinx.coroutines.CancellationException

private val cream=Color(0xFFFFF4D8)
private val pearl=Color(0xFFE7F1FF)
private val night=Color(0xE0101930)

@Composable
private fun Label(words:String,size:Int=31,light:Color=pearl) {
    Text(text=words,color=light,fontSize=size.sp,textAlign=TextAlign.Center,lineHeight=(size+9).sp)
}
@Composable
private fun Action(label:String,focus:Boolean,index:Int,select:(Int)->Unit){
    Box(Modifier.background(if(focus)cream else night,RoundedCornerShape(32.dp))
        .clickable{select(index)}.padding(horizontal=30.dp,vertical=15.dp),contentAlignment=Alignment.Center){
        Label(label,28,if(focus)Color(0xFF132440) else cream)
    }
}
@Composable
private fun Card(page:Page,press:(Boolean,Float,Float)->Unit,select:(Int)->Unit){
    val intro=page.act==Act.COVER
    val ending=page.act==Act.END
    val letter=page.act==Act.LETTER
    val latest by rememberUpdatedState(press)
    val touch=if(intro||ending||!page.ready)Modifier else Modifier.pointerInput(Unit){
        awaitEachGesture {
            val down=awaitFirstDown(requireUnconsumed=false)
            var u=down.position.x/size.width-.5f
            var v=.5f-down.position.y/size.height
            latest(true,u,v)
            try{
                while(true){
                    val event=awaitPointerEvent()
                    val point=event.changes.find{it.id==down.id}?:break
                    u=point.position.x/size.width-.5f
                    v=.5f-point.position.y/size.height
                    if(!point.pressed)break
                    latest(true,u,v)
                }
            }finally{latest(false,u,v)}
        }
    }
    Box(Modifier.size(1120.dp,742.dp).then(touch),contentAlignment=Alignment.Center){
        if(!page.ready)Label(page.words,28,cream)
        else if(intro||ending){
            Column(horizontalAlignment=Alignment.CenterHorizontally){
                Image(painterResource(R.drawable.welcome),"白色平安夜",Modifier.size(570.dp,152.dp))
                Spacer(Modifier.height(12.dp))
                Label(page.words,29)
                Spacer(Modifier.height(52.dp))
                Row(horizontalArrangement=Arrangement.spacedBy(22.dp),verticalAlignment=Alignment.CenterVertically){
                    if(intro)Action(if(page.calm)"舒缓飞行" else "标准飞行",page.focus==1,1,select)
                    Action(if(ending)"再下一场雪" else "走进雪夜",page.focus<=0,0,select)
                    if(intro)Action(if(page.hand)"手势已开启" else "开启手势",page.focus==2,2,select)
                    Action("退出",page.focus==3,3,select)
                }
            }
        }else if(letter){
            Column(horizontalAlignment=Alignment.CenterHorizontally){
                Image(painterResource(R.drawable.letter),"山那边的孩子们写给圣诞老人的信",Modifier.size(792.dp,517.dp))
                Spacer(Modifier.height(16.dp))
                Label(page.words,27,cream)
            }
        }else if(page.words.isNotBlank()){
            Box(Modifier.background(Color(0xB3091224),RoundedCornerShape(32.dp)).padding(horizontal=28.dp,vertical=12.dp)){
                Label(page.words,32,cream)
            }
        }
    }
}

@Composable
fun HomeStage(){
    val app=LocalContext.current.applicationContext as SpatialApplication
    val nav=LocalSpatialNavigator.current
    val scope=rememberCoroutineScope()
    val card=remember{mutableStateOf(Page(Act.COVER,"雪夜将至",ready=false))}
    var session by remember{mutableStateOf<WinterSession?>(null)}
    DisposableEffect(Unit){
        onDispose{session?.close();session=null}
    }
        val context=LocalContext.current
    SpatialView(modifier=Modifier.fillMaxSize().pointerInput(Unit){
        detectSpatialPointerEvent(context=context){ events->
            var handled=false
            for(event in events)if(session?.touch?.route(event)==true)handled=true
            handled
        }
    },attachments={
        AttachmentPanel(1){Card(card.value,{p,x,y->session?.touch?.input(-2L,p,x,y)}){session?.press(it)}}
    }){content,attachments->
        val run=WinterSession(app,content,attachments.entity(1),{card.value=it},{
            scope.launch{
                val a=app.foreground
                runCatching{nav.closeStage()}
                if(a!=null&&!a.isFinishing)a.finishAndRemoveTask()
            }
        })
        session=run
        try{run.setup()}
        catch(e:CancellationException){throw e}
        catch(e:Exception){
            Log.e("Winter","Failed to load spatial scene",e)
            card.value=Page(Act.COVER,"场景加载失败，请退出后重试",ready=false)
        }
    }
    LaunchedEffect(session){
        val run=session?:return@LaunchedEffect
        var t=withFrameNanos{it}
        while(true){
            val next=withFrameNanos{it}
            val dt=(next-t)*1e-9f;t=next
            if(dt>0f)run.frame(dt)
        }
    }
}
