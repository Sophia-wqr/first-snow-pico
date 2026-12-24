package art.firstsnow.spatiallab.platform

import android.app.Activity
import android.app.Application
import android.os.Bundle
import java.lang.ref.WeakReference
import com.pico.spatial.ui.foundation.dsl.launch
import art.firstsnow.spatiallab.mainApp

class SpatialApplication : Application() {
    private var visible=WeakReference<Activity>(null)
    val foreground:Activity? get()=visible.get()?.takeUnless{it.isFinishing||it.isDestroyed}
    override fun onCreate() {
        super.onCreate()
        registerActivityLifecycleCallbacks(object:ActivityLifecycleCallbacks{
            override fun onActivityCreated(a:Activity,b:Bundle?) {}
            override fun onActivityStarted(a:Activity) {}
            override fun onActivityResumed(a:Activity) {visible=WeakReference(a)}
            override fun onActivityPaused(a:Activity) {if(visible.get()===a)visible.clear()}
            override fun onActivityStopped(a:Activity) {}
            override fun onActivitySaveInstanceState(a:Activity,b:Bundle) {}
            override fun onActivityDestroyed(a:Activity) {if(visible.get()===a)visible.clear()}
        })
        launch(::mainApp)
    }
}
