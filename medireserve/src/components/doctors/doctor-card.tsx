// src/components/doctors/doctor-card.tsx
// Card de doctor reutilizable (lista de doctores y guía de síntomas).

import Link from "next/link";
import { Star } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export type DoctorCardData = {
  id: string;
  fullName: string;
  bio: string | null;
  ratingAvg: number;
  consultationFee: number | null;
  specialties: { id: string; name: string }[];
};

export function DoctorCard({
  doctor,
  slug,
}: {
  doctor: DoctorCardData;
  slug: string;
}) {
  return (
    <Link href={`/o/${slug}/doctores/${doctor.id}`}>
      <Card className="h-full transition hover:shadow-md">
        <CardHeader>
          <CardTitle className="text-lg">{doctor.fullName}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-1">
            {doctor.specialties.map((s) => (
              <Badge key={s.id} variant="secondary">
                {s.name}
              </Badge>
            ))}
          </div>
          {doctor.bio && (
            <p className="line-clamp-2 text-sm text-muted-foreground">
              {doctor.bio}
            </p>
          )}
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-1">
              <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
              {doctor.ratingAvg > 0 ? doctor.ratingAvg.toFixed(1) : "Nuevo"}
            </span>
            {doctor.consultationFee != null && (
              <span className="text-muted-foreground">
                ₡{doctor.consultationFee.toLocaleString("es-CR")}
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
