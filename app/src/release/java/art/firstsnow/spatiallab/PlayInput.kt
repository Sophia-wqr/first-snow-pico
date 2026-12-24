package art.firstsnow.spatiallab

import android.content.Context

internal class PlayInput(@Suppress("UNUSED_PARAMETER") context:Context) {
    fun tick(s:Tale,dt:Float,l:Grip?,r:Grip?)=s.tick(dt,l,r)
}
