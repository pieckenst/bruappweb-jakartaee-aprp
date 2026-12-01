package hiberlabvis;

import java.util.List;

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
                    .setParameter("fio", "%" + fio.toLowerCase() + "%")
                    .getResultList();
        }
    }

    public void insert(Stud student) {
        Transaction transaction = null;

        try (Session session = HibernateUtil
                .getSessionFactory()
                .openSession()) {

            transaction = session.beginTransaction();

            if (session.get(Stud.class, student.getFio()) != null) {
                throw new IllegalArgumentException(
                        "Студент с таким ФИО уже существует."
                );
            }

            session.persist(student);

            transaction.commit();

        } catch (RuntimeException ex) {
            if (transaction != null) {
                transaction.rollback();
            }

            throw ex;
        }
    }

    public void updateAge(String fio, int age) {
        Transaction transaction = null;

        try (Session session = HibernateUtil
                .getSessionFactory()
                .openSession()) {

            transaction = session.beginTransaction();

            Stud student = session.get(Stud.class, fio);

            if (student == null) {
                throw new IllegalArgumentException(
                        "Студент не найден."
                );
            }

            student.setAge(age);

            transaction.commit();

        } catch (RuntimeException ex) {
            if (transaction != null) {
                transaction.rollback();
            }

            throw ex;
        }
    }

    public void delete(String fio) {
        Transaction transaction = null;

        try (Session session = HibernateUtil
                .getSessionFactory()
                .openSession()) {

            transaction = session.beginTransaction();

            Stud student = session.get(Stud.class, fio);

            if (student == null) {
                throw new IllegalArgumentException(
                        "Студент не найден."
                );
            }

            session.remove(student);

            transaction.commit();

        } catch (RuntimeException ex) {
            if (transaction != null) {
                transaction.rollback();
            }

            throw ex;
        }
    }
}