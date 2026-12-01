package hiberlabvis;

import java.util.List;
import java.util.Locale;
import java.util.function.Consumer;

import org.hibernate.Session;
import org.hibernate.Transaction;

import prst.Stud;

public class StudRepository {

    public List<Stud> findAll() {
        try (Session session = HibernateUtil
                .getSessionFactory()
                .openSession()) {

            return session
                    .createQuery(
                            "from Stud order by fio",
                            Stud.class
                    )
                    .getResultList();
        }
    }

    public List<Stud> search(String fio) {
        try (Session session = HibernateUtil
                .getSessionFactory()
                .openSession()) {

            return session
                    .createQuery(
                            "from Stud where lower(fio) like :fio order by fio",
                            Stud.class
                    )
                    .setParameter("fio", "%" + fio.toLowerCase(Locale.ROOT) + "%")
                    .getResultList();
        }
    }

    private void inTransaction(Consumer<Session> operation) {
        try (Session session = HibernateUtil.getSessionFactory().openSession()) {
            Transaction transaction = session.beginTransaction();
            try {
                operation.accept(session);
                transaction.commit();
            } catch (RuntimeException ex) {
                try {
                    if (transaction.isActive()) transaction.rollback();
                } catch (RuntimeException rollbackError) {
                    ex.addSuppressed(rollbackError);
                }
                throw ex;
            }
        }
    }

    public void insert(Stud student) {
        inTransaction(session -> {
            if (session.get(Stud.class, student.getFio()) != null) {
                throw new IllegalArgumentException("Студент с таким ФИО уже существует.");
            }
            session.persist(student);
        });
    }

    public void updateAge(String fio, int age) {
        inTransaction(session -> {
            Stud student = session.get(Stud.class, fio);
            if (student == null) throw new IllegalArgumentException("Студент не найден.");
            student.setAge(age);
        });
    }

    public void delete(String fio) {
        inTransaction(session -> {
            Stud student = session.get(Stud.class, fio);
            if (student == null) throw new IllegalArgumentException("Студент не найден.");
            session.remove(student);
        });
    }
}
