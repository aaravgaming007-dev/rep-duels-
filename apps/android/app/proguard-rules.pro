# RepDuels ProGuard / R8 Rules
-keep class fun.octadevs.repduels.** { *; }

# OkHttp & Socket.IO
-dontwarn okhttp3.**
-dontwarn okio.**
-keepattributes Signature
-keepattributes *Annotation*
-keep class io.socket.** { *; }

# ML Kit Pose Detection
-keep class com.google.mlkit.vision.pose.** { *; }
