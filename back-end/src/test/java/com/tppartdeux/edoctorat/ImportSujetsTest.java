package com.tppartdeux.edoctorat;

import com.tppartdeux.edoctorat.service.professeur.ImportSujets;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static java.nio.charset.StandardCharsets.UTF_8;

class ImportSujetsTest {
    static final String COLONNES = "titre,description,email_professeur,email_codirecteur,formation_doctorale\r\n";

    @Test
    void accepteBOMEtGuillemets() {
        var lignes = ImportSujets.lire(("\uFEFF" + COLONNES + "?nergie,\"Paris, \"\"A\"\"\nSuite\",a@exemple.test,,1").getBytes(UTF_8));
        assertEquals(1, lignes.size());
        assertEquals("Paris, \"A\"\nSuite", lignes.getFirst().get(1));
        assertEquals("?nergie", lignes.getFirst().getFirst());
    }

    @Test
    void refuseFichierIncomplet() {
        assertThrows(IllegalArgumentException.class, () -> ImportSujets.lire((COLONNES + "\"abc").getBytes(UTF_8)));
        assertThrows(IllegalArgumentException.class, () -> ImportSujets.lire(new byte[]{(byte) 0xff}));
        assertThrows(IllegalArgumentException.class, () -> ImportSujets.lire("x,y\n1,2".getBytes(UTF_8)));
    }
}
