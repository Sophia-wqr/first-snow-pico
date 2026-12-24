package art.firstsnow.spatiallab

import android.content.res.AssetManager
import com.pico.spatial.core.ecs.*
import com.pico.spatial.core.ecs.resource.*
import com.pico.spatial.core.math.*
import java.nio.ByteBuffer
import java.nio.ByteOrder

internal fun V.vector()=Vector3(x,y,z)
internal fun Q.rotation()=Quat(x,y,z,w)
internal fun Vector3.v()=V(x,y,z)
internal fun Quat.q()=Q(x,y,z,w)
internal fun AssetManager.poseFile(name:String):FloatArray {
    val buf=open("noel/$name.pose").use{ByteBuffer.wrap(it.readBytes()).order(ByteOrder.LITTLE_ENDIAN).asFloatBuffer()}
    return FloatArray(buf.remaining()).also{buf.get(it)}
}

/** A single material may light an entire bank of windows. Only touch ECS on a real change. */
internal class Paint(val m:UnlitMaterial) {
    private var current=V(-1f,-1f,-1f)
    fun tint(v:V){
        if((current-v).dot(current-v)<.000006f)return
        current=v
        m.setBaseColor(Color4(v.x,v.y,v.z,1f))
    }
}
internal class Node(val e:Entity, parent:Node?=null) {
    private val transform=checkNotNull(e.components[TransformComponent::class.java])
    private var lastOn=true
    private var pos:V?=null
    private var rot:Q?=null
    private var scale:V?=null
    init {parent?.e?.addChild(e)}
    fun on(yes:Boolean):Boolean {
        if(lastOn!=yes){e.enabled=yes;lastOn=yes}
        return yes
    }
    fun here(v:V){if(v!=pos){transform.setPosition(v.vector());pos=v}}
    fun turn(v:Q){if(v!=rot){transform.setQuaternion(v.rotation());rot=v}}
    fun size(v:V){if(v!=scale){transform.setScaleVector(v.vector());scale=v}}
    fun pose(v:Pose){here(v.p);turn(v.q);size(v.s)}
    fun pose(p:V,q:Q=Q.identity,s:Float=1f){here(p);turn(q);size(uniform(s))}
    fun point(p:V,from:Node?)=e.convertPositionFrom(p.vector(),from?.e).v()
    fun rotation(q:Q,from:Node?)=e.convertRotationFrom(q.rotation(),from?.e).q()
    fun group(label:String)=Node(Entity().apply{setName(label)},this)
}

/** In-repository streams contain geometry and vertex colours only. No executable code. */
internal class Forms(val assets:AssetManager) {
    private val meshes=linkedMapOf<String,MeshResource>()
    private val palette=mutableListOf<Paint>()
    val ivory=paint()
    val gold=paint(V(1f,.69f,.258f))
    val translucent by lazy { paint(one,BlendingMode.TRANSPARENT) }
    val bloom by lazy {paint(one,BlendingMode.ADD)}
    fun paint(v:V=one,blend:BlendingMode=BlendingMode.OPAQUE):Paint {
        val m=UnlitMaterial.create(blend).apply {
            if(blend!=BlendingMode.OPAQUE)setDepthWrite(false)
            setApplyToneMapping(false)
            setCullingMode(MaterialCullingMode.NONE)
        }
        return Paint(m).also{it.tint(v);palette+=it}
    }
    fun read(name:String):ByteArray=assets.open("noel/$name.snw").use{it.readBytes()}
    fun store(name:String,bytes:ByteArray,dynamic:Boolean=false):MeshResource {
        return meshes.getOrPut(name) {
            val f=ByteBuffer.wrap(bytes).order(ByteOrder.LITTLE_ENDIAN)
            require(f.int==0x31574E53)
            val vertices=f.int
            val indices=f.int
            val stride=16
            val wide=vertices>65535
            val indexLength=indices*(if(wide)4 else 2)
            require(vertices in 1..500000 && indices in 3..2000000 && indices%3==0 && bytes.size==36+vertices*stride+indexLength)
            val centre=Vector3(f.float,f.float,f.float)
            val bounds=Vector3(f.float,f.float,f.float)
            val descriptor=RawMeshDescriptorBuilder().use { builder ->
                builder.streamLayout(RawMeshStreamLayout(bufferSlot=0,stride=stride))
                    .streamAttribute(RawMeshStreamAttribute(attribute=MeshVertexAttribute.POSITION,valueType=MeshVertexAttributeType.FLOAT3))
                    .streamAttribute(RawMeshStreamAttribute(attribute=MeshVertexAttribute.COLOR,valueType=MeshVertexAttributeType.UBYTE4,isNormalized=true,recordByteOffset=12))
                    .vertexCount(vertices).indexCount(indices)
                    .indexType(if(wide)MeshIndexSizeType.UNSIGNED_INT else MeshIndexSizeType.UNSIGNED_SHORT)
                    .isDynamic(dynamic).boundingBox(BoundingBox(center=centre,halfExtent=bounds))
                    .addSubMesh(0,indices,0,name,PrimitiveType.TRIANGLES).build()
            }
            descriptor.use { desc ->
                RawMesh.create(desc).use { raw ->
                    check(raw.populateVertexBuffer(0){it.put(bytes,36,vertices*stride);true})
                    check(raw.populateIndicesBuffer{it.put(bytes,36+vertices*stride,indexLength);true})
                    MeshResource.createWithRawMesh(raw,name)
                }
            }
        }
    }
    fun part(parent:Node,key:String,paint:Paint=ivory):Node {
        val mesh=meshes[key]?:store(key,read(key))
        return Node(ModelEntity(mesh,paint.m).apply{setName(key)},parent)
    }
    fun close() {
        meshes.values.forEach{it.close()}
        meshes.clear()
        palette.forEach{it.m.close()}
        palette.clear()
    }
}
