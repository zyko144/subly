package app.getgrind.grind;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(GymFencePlugin.class); // détection de la salle (plugin maison)
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
